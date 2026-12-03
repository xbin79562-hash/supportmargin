#!/usr/bin/env python3
"""Weekly pricing watch for SupportMargin.

Deterministically extracts public pricing for the six vendors tracked in
src/data/pricing-catalog.json using crawl4ai's JsonCssExtractionStrategy
(CSS schemas only -- no LLM anywhere in the chain), then diffs the extracted
figures against the catalog, field by field, with explicit per-field
mappings (no fuzzy matching).

Usage:
  python pricing_watch.py [--vendor ID ...] [--catalog PATH]
                          [--report-json PATH] [--report-md PATH]
                          [--dump-dir DIR] [--suggest-catalog PATH]

Exit code: 0 when every checked field matches the catalog; 1 when any
field differs or any vendor extraction fails. A failed extraction is an
alarm, never a guessed number.

Some vendors only render one billing period at a time; those use "passes"
in vendors.json: the page is fetched once per billing period, applying
deterministic UI actions (clicks / focus+Enter) from the pass config.

Environment toggles (local development only):
  PRICING_WATCH_PROXY_RELAY=1  Route Chromium through a 127.0.0.1 TCP relay
                               to the egress proxy named by HTTPS_PROXY and
                               ignore TLS errors. Needed only on networks
                               whose proxy intercepts TLS and cannot be a
                               direct Chromium CONNECT target. GitHub
                               Actions leaves this unset and runs clean.
"""
import argparse
import asyncio
import copy
import json
import os
import re
import socket
import sys
import threading
from pathlib import Path
from urllib.parse import urlparse

from playwright.async_api import async_playwright

from crawl4ai import JsonCssExtractionStrategy

HERE = Path(__file__).resolve().parent
SCHEMA_DIR = HERE / "schemas"
DEFAULT_CATALOG = HERE.parents[1] / "src" / "data" / "pricing-catalog.json"

VENDORS = ["gorgias", "text", "livechat", "helpdesk", "smartsupp", "zipchat"]


# --------------------------------------------------------------------------
# Network layer (proxy relay is a local-only hack, env-gated)
# --------------------------------------------------------------------------

def start_relay(upstream: tuple) -> int:
    """Byte-transparent TCP relay 127.0.0.1:<ephemeral> -> egress proxy.

    The proxy's auth handshake passes through untouched; credentials stay
    inside the proxy_config handed to Chromium, never stored on disk.
    """
    def pipe(a: socket.socket, b: socket.socket):
        try:
            while True:
                chunk = a.recv(65536)
                if not chunk:
                    break
                b.sendall(chunk)
        except OSError:
            pass
        finally:
            try:
                b.shutdown(socket.SHUT_WR)
            except OSError:
                pass

    def serve():
        srv = socket.socket()
        srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        srv.bind(("127.0.0.1", 0))
        srv.listen(50)
        serve.port = srv.getsockname()[1]
        while True:
            client, _ = srv.accept()
            try:
                up_sock = socket.create_connection(upstream, timeout=15)
            except OSError:
                client.close()
                continue
            threading.Thread(target=pipe, args=(client, up_sock), daemon=True).start()
            threading.Thread(target=pipe, args=(up_sock, client), daemon=True).start()

    threading.Thread(target=serve, daemon=True).start()
    while not hasattr(serve, "port"):
        threading.Event().wait(0.05)
    return serve.port


def build_proxy_config():
    """Return (proxy_config_or_None, ignore_https_errors).

    Relay mode is opt-in via PRICING_WATCH_PROXY_RELAY=1; without it the
    browser connects directly (the GitHub Actions case).
    """
    if os.environ.get("PRICING_WATCH_PROXY_RELAY") != "1":
        return None, False
    proxy_env = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    if not proxy_env:
        return None, False
    up = urlparse(proxy_env)
    relay_port = start_relay((socket.gethostbyname(up.hostname), up.port))
    proxy = {
        "server": f"http://127.0.0.1:{relay_port}",
        "username": up.username,
        "password": up.password,
    }
    return proxy, True


# JS that serializes the rendered document, inlining every shadow root's
# content in a marked <section> appended to the body, so HTML-serialization
# based extraction can see shadow-DOM pricing cards.
FLATTEN_JS = """() => {
    const shadowHtml = [];
    const walk = (root) => {
        root.querySelectorAll('*').forEach(el => {
            if (el.shadowRoot) {
                shadowHtml.push(el.shadowRoot.innerHTML);
                walk(el.shadowRoot);
            }
        });
    };
    walk(document);
    let html = document.documentElement.outerHTML;
    shadowHtml.forEach((h, i) => {
        html += `<section data-shadow-root="${i}">${h}</section>`;
    });
    return html;
}"""


async def apply_actions(page, actions):
    for action in actions:
        if "click" in action:
            await page.click(action["click"], timeout=15000)
        elif "focus_press" in action:
            # Some vendor toggles attach their handlers late and only
            # honour keyboard activation; focus + Enter is idempotent
            # for radio-style period switches, so attempt it twice.
            locator = page.locator(action["focus_press"]).first
            for _ in range(2):
                await locator.focus(timeout=15000)
                await page.keyboard.press(action.get("key", "Enter"))
                await page.wait_for_timeout(1500)
        await page.wait_for_timeout(2500)


async def fetch_flattened_html(page, url: str, actions: list) -> str:
    response = await page.goto(url, timeout=60000, wait_until="domcontentloaded")
    if response is None or response.status >= 400:
        raise RuntimeError(f"HTTP {response.status if response else 'no response'}")
    # Pages with actions need their app fully hydrated before interacting.
    await page.wait_for_timeout(6000 if actions else 3500)
    await apply_actions(page, actions)
    return await page.evaluate(FLATTEN_JS)


# --------------------------------------------------------------------------
# Money parsing (deterministic)
# --------------------------------------------------------------------------

def parse_money(text):
    if text is None:
        return None
    m = re.search(r"\$\s*([\d,]+(?:\.\d+)?)", str(text))
    return float(m.group(1).replace(",", "")) if m else None


def all_money(text):
    return [float(m.replace(",", ""))
            for m in re.findall(r"\$\s*([\d,]+(?:\.\d+)?)", str(text or ""))]


def parse_int(text):
    if text is None:
        return None
    m = re.search(r"([\d,]+)", str(text))
    return int(m.group(1).replace(",", "")) if m else None


def num_eq(a, b):
    if a is None or b is None:
        return False
    return abs(float(a) - float(b)) < 0.005


def value_eq(a, b):
    """Field equality: numeric fields compare numerically; string fields
    (e.g. LiveChat Enterprise pricing, tracked as 'custom') compare as
    strings. None on either side is always a mismatch (an alarm)."""
    if a is None or b is None:
        return False
    if isinstance(a, str) or isinstance(b, str):
        return str(a) == str(b)
    return num_eq(a, b)


def norm(text):
    return re.sub(r"\s+", " ", str(text or "")).strip()


# --------------------------------------------------------------------------
# Per-vendor post-processors.
#
# Each takes (passes, catalog) where passes maps pass name ->
# {"raw": <JsonCss output>, "html": <flattened html>}, and returns
# {"checks": [...], "notes": [...]}. A check is
# {"field": <explicit catalog field path>, "extracted": <value or None>};
# the runner fills in the catalog value. Extracted None means "not found
# on the page" and always counts as a mismatch (an alarm, not a guess).
# --------------------------------------------------------------------------

def pp_gorgias(passes, catalog):
    raw = passes["default"]["raw"]
    html = passes["default"]["html"]
    tiers = {}
    for card in raw:
        name = (card.get("tier") or "").strip().lower()
        if name not in ("starter", "basic", "pro", "advanced"):
            continue
        rows = [r.get("row_text", "") for r in card.get("rows", [])]
        helpdesk_price = None
        for row in rows:
            if row.lower().startswith("helpdesk"):
                helpdesk_price = parse_money(row)
        m = re.search(r"([\d,]+)\s*tickets?", card.get("card_text", "") or "", re.I)
        tiers[name] = {
            "monthlyRate": helpdesk_price,
            "includedTickets": int(m.group(1).replace(",", "")) if m else None,
        }
    # Annual per-month rates are published in the page's JSON-LD offers:
    # each tier Offer carries UnitPriceSpecifications named
    # "Per month, billed annually" / "Per month, billed monthly". Parse
    # structurally and key on the specification name only -- the page
    # also embeds a Product block whose offers are bundle prices with
    # unnamed specifications; those are ignored.
    annual = {}
    monthly_only = []

    def walk(node):
        if isinstance(node, dict):
            if node.get("@type") == "Offer" and (node.get("name") or "").lower() \
                    in ("starter", "basic", "pro", "advanced"):
                tier = node["name"].lower()
                specs = node.get("priceSpecification") or []
                if isinstance(specs, dict):
                    specs = [specs]
                annual_price = None
                monthly_price = None
                for spec in specs:
                    if not isinstance(spec, dict):
                        continue
                    spec_name = (spec.get("name") or "").lower()
                    try:
                        price = float(spec.get("price"))
                    except (TypeError, ValueError):
                        continue
                    if "billed annually" in spec_name:
                        annual_price = price
                    elif "billed monthly" in spec_name:
                        monthly_price = price
                if annual_price is not None:
                    annual[tier] = annual_price
                elif monthly_price is not None:
                    # Monthly-only tier: the vendor publishes exactly one
                    # price, and the catalog models annualRate as that
                    # same figure.
                    annual[tier] = monthly_price
                    monthly_only.append(tier)
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>',
                         html, re.S):
        try:
            walk(json.loads(m.group(1)))
        except (ValueError, TypeError):
            continue
    checks = []
    for tier in ("starter", "basic", "pro", "advanced"):
        got = tiers.get(tier, {})
        checks.append({"field": f"gorgias.tiers.{tier}.monthlyRate",
                       "extracted": got.get("monthlyRate")})
        checks.append({"field": f"gorgias.tiers.{tier}.includedTickets",
                       "extracted": got.get("includedTickets")})
        checks.append({"field": f"gorgias.tiers.{tier}.annualRate",
                       "extracted": annual.get(tier)})
    notes = []
    if monthly_only:
        notes.append(
            "Tiers publishing no annual billing (" +
            ", ".join(monthly_only) +
            ") are monthly-only; their annualRate is checked against the "
            "single published monthly price, matching how the catalog "
            "models them.")
    return {"checks": checks, "notes": notes}


def _text_family_checks(passes, vendor):
    """Text and HelpDesk publish the same comparison-table rows:
    'Price per user (billed monthly)' -> [Essential, Growth] and
    'Price per user (billed yearly)'  -> [Essential, Growth]."""
    rows = [norm(r.get("row_text")) for r in passes["default"]["raw"]]
    monthly = next((r for r in rows
                    if r.startswith("Price per user (billed monthly)")), None)
    yearly = next((r for r in rows
                   if r.startswith("Price per user (billed yearly)")), None)
    mvals = all_money(monthly) if monthly else []
    yvals = all_money(yearly) if yearly else []
    checks = []
    for i, plan in enumerate(("essential", "growth")):
        checks.append({"field": f"{vendor}.plans.{plan}.monthlySeatRate",
                       "extracted": mvals[i] if len(mvals) > i else None})
        checks.append({"field": f"{vendor}.plans.{plan}.annualSeatRate",
                       "extracted": yvals[i] if len(yvals) > i else None})
    return checks


def pp_text(passes, catalog):
    return {"checks": _text_family_checks(passes, "text"), "notes": []}


def pp_helpdesk(passes, catalog):
    notes = [
        "HelpDesk's pricing page presents Text's unified pricing "
        "(its own heading: 'Text pricing plans'); the catalog models "
        "HelpDesk via reusesPricingFrom=text, so fields map to the text "
        "record. The page's JSON-LD still carries legacy Team/Business "
        "offers ($34/$29, $59/$50) that do not appear in the visible "
        "pricing tables; they are not used.",
    ]
    return {"checks": _text_family_checks(passes, "helpdesk"), "notes": notes}


def pp_livechat(passes, catalog):
    """LiveChat publishes the unified Text-family lineup (Essential /
    Growth / Enterprise, 'AI Agents included'). The page FAQ states both
    billing periods explicitly ('Essential costs $19 per user a month
    billed yearly, or $25 billed monthly'), so per-seat rates are taken
    from the FAQ; Enterprise publishes no public price and is tracked
    as the string 'custom'."""
    cards = {}
    for card in passes["default"]["raw"]:
        name = norm(card.get("plan")).lower()
        if name:
            cards[name] = norm(card.get("card_text"))
    html = passes["default"]["html"]
    checks = []
    for plan in ("essential", "growth"):
        faq = re.search(
            rf"{plan.capitalize()} costs \$([\d.]+) per user a month "
            r"billed yearly, or \$([\d.]+) billed monthly", html)
        checks.append({"field": f"livechat.plans.{plan}.monthlySeatRate",
                       "extracted": float(faq.group(2)) if faq else None})
        checks.append({"field": f"livechat.plans.{plan}.annualSeatRate",
                       "extracted": float(faq.group(1)) if faq else None})
    checks.append({"field": "livechat.plans.enterprise.pricing",
                   "extracted": "custom" if "enterprise" in cards else None})
    notes = [
        "LiveChat's Starter/Team plans are gone: the catalog now tracks "
        "the unified Essential / Growth per-seat rates (from the page "
        "FAQ, which states both billing periods) and Enterprise as "
        "'custom' (no public price published).",
    ]
    missing = [p for p in ("essential", "growth", "enterprise")
               if p not in cards]
    if missing:
        notes.append(
            "Plan cards not found on the page for: " + ", ".join(missing)
            + "; the affected fields are reported as not found.")
    return {"checks": checks, "notes": notes}


def _smartsupp_plan_price(section_texts, plan_label):
    pattern = re.compile(
        rf"\b{plan_label}\b[^$]{{0,60}}?\$\s*([\d,]+(?:\.\d+)?)")
    for text in section_texts:
        m = pattern.search(text)
        if m:
            return float(m.group(1).replace(",", ""))
    return None


def pp_smartsupp(passes, catalog):
    checks = []
    for plan in ("solo", "plus", "expert"):
        label = plan.capitalize()
        annual_texts = [norm(s.get("section_text"))
                        for s in passes["annual"]["raw"]]
        monthly_texts = [norm(s.get("section_text"))
                         for s in passes["monthly"]["raw"]]
        checks.append({"field": f"smartsupp.seatPlans.{plan}.annualRate",
                       "extracted": _smartsupp_plan_price(annual_texts, label)})
        checks.append({"field": f"smartsupp.seatPlans.{plan}.monthlyRate",
                       "extracted": _smartsupp_plan_price(monthly_texts, label)})
    notes = [
        "Smartsupp renders multi-currency prices; extraction anchors on "
        "the plan name followed by the USD ($) figure. Annual pass is the "
        "page default; the monthly pass activates the 'Pay monthly' "
        "toggle via focus+Enter (the toggle ignores synthetic clicks).",
    ]
    return {"checks": checks, "notes": notes}


def _zipchat_cards(raw):
    cards = {}
    for card in raw:
        name = norm(card.get("plan")).lower()
        if name:
            cards[name] = norm(card.get("card_text"))
    return cards


def pp_zipchat(passes, catalog):
    annual_cards = _zipchat_cards(passes["annual"]["raw"])
    monthly_cards = _zipchat_cards(passes["monthly"]["raw"])
    checks = []
    for plan in ("starter", "pro", "scale"):
        atext = annual_cards.get(plan, "")
        mtext = monthly_cards.get(plan, "")
        replies = None
        m = re.search(r"([\d,]+)\s*replies per month", atext)
        if m:
            replies = int(m.group(1).replace(",", ""))
        checks.append({"field": f"zipchat.replyTiers.{plan}.annualRate",
                       "extracted": parse_money(atext)})
        checks.append({"field": f"zipchat.replyTiers.{plan}.monthlyRate",
                       "extracted": parse_money(mtext)})
        checks.append({"field": f"zipchat.replyTiers.{plan}.includedReplies",
                       "extracted": replies})
    notes = []
    if "scale plus" in annual_cards:
        notes.append(
            "Zipchat also publishes a fourth tier, 'Scale Plus' "
            f"({parse_money(annual_cards['scale plus'])} billed annually), "
            "which the catalog does not track; it is reported here only.")
    notes.append(
        "In the monthly pass the card caption still reads 'Billed "
        "annually' (a vendor page quirk); the pass itself defines the "
        "billing period and the displayed price changes accordingly.")
    return {"checks": checks, "notes": notes}


POSTPROCESSORS = {
    "gorgias": pp_gorgias,
    "text": pp_text,
    "livechat": pp_livechat,
    "helpdesk": pp_helpdesk,
    "smartsupp": pp_smartsupp,
    "zipchat": pp_zipchat,
}


# --------------------------------------------------------------------------
# Catalog access: explicit field paths -> values
# --------------------------------------------------------------------------

def catalog_value(catalog, field):
    parts = field.split(".")
    vendor = parts[0]
    products = catalog["products"]
    if vendor == "gorgias":
        tier = next(t for t in products["gorgias"]["tiers"] if t["id"] == parts[2])
        return tier[parts[3]]
    if vendor in ("text", "livechat"):
        return products[vendor]["plans"][parts[2]][parts[3]]
    if vendor == "helpdesk":
        # HelpDesk reuses Text's unified pricing record in the catalog.
        return products["text"]["plans"][parts[2]][parts[3]]
    if vendor == "smartsupp":
        return products["smartsupp"]["seatPlans"][parts[2]][parts[3]]
    if vendor == "zipchat":
        tier = next(t for t in products["zipchat"]["replyTiers"]
                    if t["label"].lower() == parts[2])
        return tier[parts[3]]
    raise KeyError(field)


def set_catalog_value(catalog, field, value):
    parts = field.split(".")
    vendor = parts[0]
    products = catalog["products"]
    if vendor == "gorgias":
        tier = next(t for t in products["gorgias"]["tiers"] if t["id"] == parts[2])
        tier[parts[3]] = value
        return
    if vendor in ("text", "livechat"):
        products[vendor]["plans"][parts[2]][parts[3]] = value
        return
    if vendor == "helpdesk":
        products["text"]["plans"][parts[2]][parts[3]] = value
        return
    if vendor == "smartsupp":
        products["smartsupp"]["seatPlans"][parts[2]][parts[3]] = value
        return
    if vendor == "zipchat":
        tier = next(t for t in products["zipchat"]["replyTiers"]
                    if t["label"].lower() == parts[2])
        tier[parts[3]] = value
        return
    raise KeyError(field)


# --------------------------------------------------------------------------
# Runner
# --------------------------------------------------------------------------

async def run_vendor(browser_context, vendor, catalog, dump_dir):
    cfg = json.loads((HERE / "vendors.json").read_text())[vendor]
    schema = json.loads((SCHEMA_DIR / cfg["schema"]).read_text())
    strategy = JsonCssExtractionStrategy(schema)
    passes_cfg = cfg.get("passes") or {"default": cfg.get("clicks", [])}
    passes = {}
    for pass_name, actions in passes_cfg.items():
        # Normalize legacy plain-selector clicks into action dicts.
        normalized = [a if isinstance(a, dict) else {"click": a} for a in actions]
        page = await browser_context.new_page()
        try:
            html = await fetch_flattened_html(page, cfg["url"], normalized)
        finally:
            await page.close()
        raw = strategy.extract(cfg["url"], html)
        passes[pass_name] = {"raw": raw, "html": html}
        if dump_dir:
            Path(dump_dir, f"{vendor}.{pass_name}.html").write_text(html)
            Path(dump_dir, f"{vendor}.{pass_name}.raw.json").write_text(
                json.dumps(raw, indent=2, ensure_ascii=False))
    result = POSTPROCESSORS[vendor](passes, catalog)
    checks = result["checks"]
    for check in checks:
        check["catalog"] = catalog_value(catalog, check["field"])
        check["match"] = value_eq(check["catalog"], check["extracted"])
    return {"vendor": vendor, "url": cfg["url"], "checks": checks,
            "notes": result.get("notes", []),
            "ok": all(c["match"] for c in checks)}


async def main_async(args) -> int:
    catalog = json.loads(Path(args.catalog).read_text())
    vendors = args.vendor or VENDORS
    proxy, ignore_https = build_proxy_config()
    results = []
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True, args=["--no-sandbox"])
        context = await browser.new_context(proxy=proxy, ignore_https_errors=ignore_https)
        for vendor in vendors:
            try:
                res = await run_vendor(context, vendor, catalog, args.dump_dir)
                status = "OK  " if res["ok"] else "DIFF"
                print(f"[{status}] {vendor}: "
                      f"{sum(c['match'] for c in res['checks'])}/{len(res['checks'])} fields match")
                results.append(res)
            except Exception as exc:  # extraction failure = alarm, not a guess
                print(f"[FAIL] {vendor}: {exc}")
                results.append({"vendor": vendor, "ok": False,
                                "error": str(exc), "checks": [], "notes": []})
        await browser.close()

    all_ok = all(r["ok"] for r in results)
    report = {"all_ok": all_ok, "vendors": results}
    if args.report_json:
        Path(args.report_json).write_text(json.dumps(report, indent=2))
    if args.report_md:
        Path(args.report_md).write_text(render_markdown(report))
    if args.suggest_catalog and not all_ok:
        suggested = copy.deepcopy(catalog)
        changed = False
        for res in results:
            for check in res.get("checks", []):
                if not check["match"] and check["extracted"] is not None:
                    value = check["extracted"]
                    if isinstance(value, float) and value.is_integer():
                        value = int(value)
                    set_catalog_value(suggested, check["field"], value)
                    changed = True
        if changed:
            Path(args.suggest_catalog).write_text(
                json.dumps(suggested, indent=2, ensure_ascii=False) + "\n")
    return 0 if all_ok else 1


def render_markdown(report) -> str:
    lines = ["# Pricing watch report", ""]
    lines.append("Overall: " + (
        "all vendors match the catalog" if report["all_ok"]
        else "DIFFS OR FAILURES FOUND"))
    lines.append("")
    for res in report["vendors"]:
        lines.append(f"## {res['vendor']}")
        if res.get("error"):
            lines.append(f"- EXTRACTION FAILED: {res['error']}")
            lines.append("")
            continue
        lines.append(f"Source: {res['url']}")
        lines.append("")
        lines.append("| Field | Catalog | Extracted | Match |")
        lines.append("|---|---|---|---|")
        for c in res["checks"]:
            lines.append(f"| {c['field']} | {c['catalog']} | {c['extracted']} | "
                         f"{'yes' if c['match'] else 'NO'} |")
        lines.append("")
        for note in res.get("notes", []):
            lines.append(f"> {note}")
            lines.append("")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--vendor", action="append", choices=VENDORS)
    parser.add_argument("--catalog", default=str(DEFAULT_CATALOG))
    parser.add_argument("--report-json")
    parser.add_argument("--report-md")
    parser.add_argument("--suggest-catalog")
    parser.add_argument("--dump-dir")
    args = parser.parse_args()
    if args.dump_dir:
        Path(args.dump_dir).mkdir(parents=True, exist_ok=True)
    return asyncio.run(main_async(args))


if __name__ == "__main__":
    sys.exit(main())
