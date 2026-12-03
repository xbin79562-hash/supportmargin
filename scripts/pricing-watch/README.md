# Pricing watch

Deterministic weekly check that the public pricing in
`src/data/pricing-catalog.json` still matches what the six tracked vendors
publish on their own pricing pages.

## How it works

1. Each vendor's pricing page is rendered in headless Chromium
   (Playwright). Shadow-DOM content is inlined into the serialized HTML,
   because several vendors (e.g. Gorgias) keep their pricing cards inside
   web-component shadow roots that plain HTML fetches cannot see.
2. Prices are extracted with crawl4ai's `JsonCssExtractionStrategy` using
   the CSS schemas in `schemas/` — deterministic selector extraction.
   **No LLM is used anywhere in the chain**, so the tool can fail loudly
   but can never invent a number.
3. Per-vendor post-processors (`pricing_watch.py`) map extracted values
   onto explicit catalog field paths (e.g.
   `text.plans.growth.monthlySeatRate`) — field-by-field, no fuzzy
   matching — and diff them against the catalog.
4. Vendors that only render one billing period at a time (Smartsupp,
   Zipchat) are fetched in two passes (`vendors.json`): the default view
   plus a pass that activates the monthly-billing toggle with
   deterministic UI actions.

## Usage

```sh
pip install -r requirements.txt
python -m playwright install chromium

python pricing_watch.py                       # all six vendors
python pricing_watch.py --vendor gorgias      # one vendor (repeatable)
python pricing_watch.py --report-md report.md --report-json report.json
python pricing_watch.py --suggest-catalog suggested.json
python pricing_watch.py --dump-dir ./dump     # keep flattened HTML + raw
                                              # extraction per vendor/pass
```

Exit code is `0` when every checked field matches the catalog and `1`
when any field differs or any vendor fails to extract. A failure is an
alarm: the report shows exactly which fields were not found.

`--suggest-catalog PATH` writes a copy of the catalog with every
successfully extracted, differing field replaced by the extracted value
(fields that could not be extracted are left untouched). It is a review
aid for the pull request the weekly workflow opens — never applied
automatically.

## Local-network toggle

On networks whose egress proxy intercepts TLS and cannot be a direct
Chromium CONNECT target, set `PRICING_WATCH_PROXY_RELAY=1` (with
`HTTPS_PROXY` set) to route Chromium through a local 127.0.0.1 relay and
ignore TLS errors. GitHub Actions leaves this unset and connects
directly. Do not enable it in CI.

## Maintenance: when a vendor redesigns its pricing page

1. Run `python pricing_watch.py --vendor <id> --dump-dir ./dump` and
   inspect `dump/<id>.<pass>.html` / `.raw.json` to see what the page
   renders now.
2. Update the vendor's schema in `schemas/` (CSS selectors only) and/or
   its post-processor mapping in `pricing_watch.py`.
3. Re-run until the vendor's fields extract again; verify each value by
   eye against the live page once before trusting the diff.
4. If a vendor renames or drops plans (as LiveChat did when it moved to
   the unified Text-family lineup), the watch reports the catalog fields
   as *not found* on purpose. That is a catalog decision for a human —
   update the catalog model first, then the field mappings.
