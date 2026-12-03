import type { Metadata } from "next";
import Link from "next/link";
import AffiliateNotice from "@/components/affiliate-notice";
import JsonLd from "@/components/json-ld";
import {
  AFFILIATE_FALLBACK_HREF,
  affiliateLinks,
  getAffiliateUrl,
  type AffiliateKey,
} from "@/config/affiliates";
import {
  computeScenario,
  getDefaultAssumptions,
  getDefaultInputs,
  getProductDisplayMeta,
  PRICING_LABEL,
  pricingCatalog,
  type ProductKey,
  type ScenarioResult,
} from "@/lib/pricing/engine";

const catalog = pricingCatalog;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/gorgias-vs-livechat`;
const PAGE_SUB_ID = "gorgias-vs-livechat";
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});
const usdRate = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const metadata: Metadata = {
  title: "Gorgias vs LiveChat",
  description:
    "Gorgias vs LiveChat modeled on one scenario: per-ticket and per-resolution meters against flat per-seat pricing with AI agents included, at two team sizes.",
  alternates: {
    canonical: "/gorgias-vs-livechat",
  },
  openGraph: {
    type: "website",
    url: "/gorgias-vs-livechat",
    title: "Gorgias vs LiveChat | SupportMargin",
    description:
      "Two billing structures modeled on the same tickets, AI rate and seats, using public pricing verified 2026-11.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Gorgias vs LiveChat | SupportMargin",
    description:
      "Per-ticket meters vs per-seat pricing, modeled side by side.",
  },
};

function VendorCta({ affiliateKey }: { affiliateKey: AffiliateKey }) {
  const href = getAffiliateUrl(affiliateKey, PAGE_SUB_ID);
  const pending =
    !affiliateLinks[affiliateKey].href.trim() ||
    href === AFFILIATE_FALLBACK_HREF;

  if (pending) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex cursor-not-allowed items-center justify-center border border-line px-4 py-2 text-xs uppercase tracking-[0.12em] text-muted"
      >
        No active partner link
      </button>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener"
      className="inline-flex items-center gap-1.5 border border-accent px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-accent hover:bg-highlight"
    >
      Review on vendor site
      <span aria-hidden="true">↗</span>
    </a>
  );
}

function totalFor(key: ProductKey, scenario: ScenarioResult): number {
  if (key === "gorgias") return scenario.gorgias.monthly;
  return scenario.comparisons.find((card) => card.key === key)?.monthly ?? 0;
}

function detailFor(key: ProductKey, scenario: ScenarioResult): string {
  if (key === "gorgias") {
    const g = scenario.gorgias;
    return `${g.tier.label} tier selected · ${usd.format(g.rate)} tier rate + ${usd.format(g.ticketOverage)} ticket overage + ${usd.format(g.aiCharges)} AI resolution charges`;
  }
  return scenario.comparisons.find((card) => card.key === key)?.detail ?? "";
}

export default function GorgiasVsLiveChatPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const growthInputs = { ...inputs, tickets: 3000, seats: 5 };

  const defaultMonthly = computeScenario(inputs, assumptions, "monthly");
  const defaultAnnual = computeScenario(inputs, assumptions, "annual");
  const growthMonthly = computeScenario(growthInputs, assumptions, "monthly");
  const growthAnnual = computeScenario(growthInputs, assumptions, "annual");

  const gorgiasMeta = getProductDisplayMeta("gorgias");
  const livechatMeta = getProductDisplayMeta("livechat");
  const livechat = catalog.products.livechat;
  const gorgiasTiers = catalog.products.gorgias.tiers;

  const gDefault = totalFor("gorgias", defaultMonthly);
  const gDefaultAnnual = totalFor("gorgias", defaultAnnual);
  const gGrowth = totalFor("gorgias", growthMonthly);
  const lDefault = totalFor("livechat", defaultMonthly);
  const lDefaultAnnual = totalFor("livechat", defaultAnnual);
  const lGrowth = totalFor("livechat", growthMonthly);

  const answerCapsule = `On one shared scenario — ${inputs.tickets.toLocaleString("en-US")} tickets a month, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats — the Gorgias-style baseline models at ${usd.format(gDefault)} per month on monthly billing, against ${usd.format(lDefault)} for LiveChat. The difference is structural, not a discount: Gorgias meters tickets above a tier allowance and charges again per AI resolution, while LiveChat charges per seat with AI agents included in the plan. At ${growthInputs.tickets.toLocaleString("en-US")} tickets and ${growthInputs.seats} seats the same structures model at ${usd.format(gGrowth)} and ${usd.format(lGrowth)}. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "Which is cheaper at 1,000 tickets and 2 seats?",
      answer: `In the model, LiveChat — by a wide margin. LiveChat totals ${usd.format(lDefault)} per month on monthly billing (${usd.format(lDefaultAnnual)} on annual billing), because the model prices ${inputs.seats} seats at the Essential per-seat rate of ${usd.format(livechat.plans.essential.monthlySeatRate)}. The Gorgias-style baseline totals ${usd.format(gDefault)} (${usd.format(gDefaultAnnual)} annual): a tier rate plus ticket overage plus ${usd.format(defaultMonthly.gorgias.aiCharges)} of per-resolution AI charges. Read the totals as billing structures, not as a like-for-like feature verdict — the catalog records different Shopify workflow depth for the two.`,
    },
    {
      question: "Why is the modeled gap so large?",
      answer: `Because most of the Gorgias baseline's default bill is usage, not subscription. Of the ${usd.format(gDefault)} monthly total, ${usd.format(defaultMonthly.gorgias.ticketOverage)} is ticket overage above the selected tier's allowance and ${usd.format(defaultMonthly.gorgias.aiCharges)} is the AI resolution meter at the modeled fee of ${usdRate.format(assumptions.aiFeeMonthly)} per resolution. LiveChat's record has neither meter: its AI agents are included in the per-seat plan, so its total is seats multiplied by one rate.`,
    },
    {
      question: "Does LiveChat charge extra for AI resolutions?",
      answer:
        "Not in the pricing recorded in our catalog. LiveChat's record states that AI agents are included in the plans, and the model adds no per-resolution charge on top of the seat rate. That is the sharpest structural difference on this page: on the Gorgias side, raising the AI resolution rate raises the bill; on the LiveChat side, it does not move the total at all.",
    },
    {
      question: "What happens to both bills at 3,000 tickets a month?",
      answer: `The Gorgias-style baseline climbs to ${usd.format(gGrowth)} per month on monthly billing, because overage and AI charges scale with volume. LiveChat rises only to ${usd.format(lGrowth)} — and only because the scenario also grows the team from ${inputs.seats} to ${growthInputs.seats} seats. At a fixed headcount, LiveChat's modeled total would not change with ticket volume at all; the Gorgias total changes with every ticket above the tier allowance.`,
    },
    {
      question: "Which is easier to budget for?",
      answer:
        "LiveChat, by construction: the bill is known before the month starts and changes only when headcount or plan changes. The Gorgias-style bill is partly unknowable in advance, because two of its three components are meters that settle after the month's volume is known. Teams that have lived through a peak-season invoice surprise are usually pricing that predictability, not just the lower total.",
    },
  ];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Gorgias vs LiveChat",
        item: pageUrl,
      },
    ],
  };

  return (
    <article className="py-16 sm:py-20">
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />

      <header className="max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">
          Head-to-head / Gorgias vs LiveChat
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Gorgias vs LiveChat: per-ticket meters vs per-seat pricing
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          These two products bill for support in opposite ways. Gorgias
          meters volume — tickets above a tier allowance, plus a second
          charge per AI resolution. LiveChat meters headcount — a flat
          per-seat rate with AI agents included. This page models both on
          the same tickets, AI rate and seats, from the same public pricing
          catalog, so the structures can be compared rather than the
          marketing.
        </p>
      </header>

      <AffiliateNotice className="mt-8 max-w-3xl" />

      <p className="mt-3 max-w-3xl text-xs leading-6 text-muted">
        Verify live pricing on vendor site. All amounts shown are modeled
        estimates from editable assumptions, not verified quotes. Gorgias is
        modeled as this site&apos;s baseline and carries no partner link.
      </p>

      <section className="mt-12 max-w-4xl" aria-labelledby="short-answer">
        <h2
          id="short-answer"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Short answer
        </h2>
        <p className="mt-4 border-l-2 border-accent pl-5 text-base leading-8 text-ink">
          {answerCapsule}
        </p>
        <p className="mt-3 text-xs leading-5 text-muted">{PRICING_LABEL}.</p>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="cost-table"
      >
        <h2
          id="cost-table"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Same-scenario cost comparison
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. Both scenarios hold the AI resolution rate at{" "}
          {inputs.aiRate}%. The default is{" "}
          {inputs.tickets.toLocaleString("en-US")} tickets with{" "}
          {inputs.seats} seats; the growth scenario is{" "}
          {growthInputs.tickets.toLocaleString("en-US")} tickets with{" "}
          {growthInputs.seats} seats. Annual-plan figures are the effective
          monthly totals under annual billing.
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Option</th>
                <th className="py-3 pr-6 font-medium">Billing model</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Default · monthly plan
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Default · annual plan
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Growth · monthly plan
                </th>
                <th className="py-3 text-right font-medium">
                  Growth · annual plan
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-6 font-medium">
                  Gorgias (modeled baseline)
                  <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                    {detailFor("gorgias", defaultMonthly)}
                  </span>
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {catalog.products.gorgias.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(gDefault)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(gDefaultAnnual)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(gGrowth)}
                </td>
                <td className="py-4 text-right font-mono">
                  {usd.format(totalFor("gorgias", growthAnnual))}
                </td>
              </tr>
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-6 font-medium">
                  LiveChat
                  <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                    {detailFor("livechat", defaultMonthly)}
                  </span>
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {catalog.products.livechat.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(lDefault)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(lDefaultAnnual)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(lGrowth)}
                </td>
                <td className="py-4 text-right font-mono">
                  {usd.format(totalFor("livechat", growthAnnual))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          At the default scenario the modeled difference is{" "}
          {usd.format(gDefault - lDefault)} per month on monthly billing.
          Treat that as the price of two different structures — and of the
          workflow depth the next sections describe — not as a savings
          promise.
        </p>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="how-each-bills"
      >
        <h2
          id="how-each-bills"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          How each side bills
        </h2>
        <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <div>
            <h3 className="font-serif text-lg">Gorgias: two usage meters</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              {catalog.products.gorgias.notes} The recorded tiers are:
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                    <th className="py-2 pr-4 font-medium">Tier</th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Monthly
                    </th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Annual / mo
                    </th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Tickets incl.
                    </th>
                    <th className="py-2 text-right font-medium">Overage</th>
                  </tr>
                </thead>
                <tbody>
                  {gorgiasTiers.map((tier) => (
                    <tr key={tier.id} className="border-b border-line">
                      <td className="py-3 pr-4 font-medium">{tier.label}</td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {usd.format(tier.monthlyRate)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {tier.monthlyOnly
                          ? "—"
                          : usd.format(tier.annualRate)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {tier.includedTickets.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 text-right font-mono">
                        {usdRate.format(tier.overagePerTicket)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs leading-6 text-muted">
              AI resolutions are modeled on top at{" "}
              {usdRate.format(assumptions.aiFeeMonthly)} per resolution on
              monthly billing ({usdRate.format(assumptions.aiFeeAnnual)} on
              annual billing) — an editable assumption in the calculator,
              stated here because it is the largest single component of the
              default Gorgias total.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-lg">LiveChat: one seat meter</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              {livechat.notes}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                    <th className="py-2 pr-4 font-medium">Plan</th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Monthly / seat
                    </th>
                    <th className="py-2 text-right font-medium">
                      Annual / seat
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-line">
                    <td className="py-3 pr-4 font-medium">
                      {livechat.plans.essential.label}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">
                      {usd.format(livechat.plans.essential.monthlySeatRate)}
                    </td>
                    <td className="py-3 text-right font-mono">
                      {usd.format(livechat.plans.essential.annualSeatRate)}
                    </td>
                  </tr>
                  <tr className="border-b border-line">
                    <td className="py-3 pr-4 font-medium">
                      {livechat.plans.growth.label}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">
                      {usd.format(livechat.plans.growth.monthlySeatRate)}
                    </td>
                    <td className="py-3 text-right font-mono">
                      {usd.format(livechat.plans.growth.annualSeatRate)}
                    </td>
                  </tr>
                  <tr className="border-b border-line">
                    <td className="py-3 pr-4 font-medium">
                      {livechat.plans.enterprise.label}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">—</td>
                    <td className="py-3 text-right font-mono">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs leading-6 text-muted">
              Enterprise is custom-priced in the published lineup, recorded
              without a rate and not modeled. The model prices both published
              seat rates and selects the cheaper, which at the recorded rates
              is Essential.
            </p>
          </div>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="fit"
      >
        <h2
          id="fit"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Who each one fits
        </h2>
        <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-2">
          <div className="border-t border-line pt-5">
            <h3 className="font-serif text-lg">Choose Gorgias if…</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Best for:</span>{" "}
              {gorgiasMeta.bestFor}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {gorgiasMeta.tradeoffNote}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              The modeled premium buys the deepest Shopify sidebar order
              integration in this catalog. If your agents refund and edit
              orders inside the helpdesk all day, that depth is the thing
              being priced — the meters are its cost structure.
            </p>
          </div>
          <div className="border-t border-line pt-5">
            <h3 className="font-serif text-lg">Choose LiveChat if…</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Best for:</span>{" "}
              {livechatMeta.bestFor}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {livechatMeta.tradeoffNote}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              A poor fit, on the structure recorded here: teams with many
              occasional helpers rather than a stable seat count, because a
              per-seat meter charges for headcount whether or not those
              seats handle tickets in a given month.
            </p>
          </div>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="switching"
      >
        <h2
          id="switching"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Switching between them
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            Moving from Gorgias to LiveChat is a change of meter, not just of
            vendor: you stop counting tickets and AI resolutions and start
            counting seats. Count seats honestly before comparing totals —
            every agent who needs inbox access is a seat, including
            part-time help during peak weeks.
          </p>
          <p>
            The workflow cost sits on the Gorgias side of the ledger.
            Sidebar order actions that agents use daily have to be rebuilt
            or worked around, because the catalog records LiveChat&apos;s
            Shopify order actions as shallower. Export ticket history,
            macros and customer records before any trial ends, run both
            inboxes in parallel through one peak period, and time the switch
            against the renewal terms of the plan you are leaving.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Gorgias vs LiveChat FAQ
        </h2>
        <div className="mt-8 grid gap-8">
          {faqItems.map((item) => (
            <div key={item.question} className="border-b border-line pb-6">
              <h3 className="font-serif text-lg">{item.question}</h3>
              <p className="mt-3 text-sm leading-7 text-muted">{item.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="next-steps"
      >
        <h2
          id="next-steps"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Check both vendors
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col border border-line p-5">
            <h3 className="font-serif text-lg">Gorgias</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              Modeled default: {usd.format(gDefault)} per month. Gorgias is
              this site&apos;s modeled baseline and carries no partner link;
              the pricing breakdown is the next step.
            </p>
            <div className="mt-auto pt-5">
              <Link
                href="/gorgias-pricing"
                className="inline-flex items-center gap-1.5 border border-line px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-ink hover:bg-highlight"
              >
                Gorgias pricing breakdown
              </Link>
            </div>
          </div>
          <div className="flex flex-col border border-line p-5">
            <h3 className="font-serif text-lg">LiveChat</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              Modeled default: {usd.format(lDefault)} per month.{" "}
              {detailFor("livechat", defaultMonthly)}.
            </p>
            <div className="mt-auto pt-5">
              <VendorCta affiliateKey="livechat" />
            </div>
          </div>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="research-links"
      >
        <h2
          id="research-links"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Related research
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="border border-line p-5">
            <Link
              href="/gorgias-cost-calculator"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias cost calculator →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              Re-run every figure on this page with your own ticket volume, AI
              rate, seats and AI fee.
            </p>
          </div>
          <div className="border border-line p-5">
            <Link
              href="/livechat-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              LiveChat pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The unified per-seat plans behind the LiveChat total on this
              page, with AI agents included.
            </p>
          </div>
          <div className="border border-line p-5">
            <Link
              href="/gorgias-alternatives"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias alternatives →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              All five modeled replacements on the same scenario, with a
              migration checklist.
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-sm leading-7 text-muted">
          More head-to-head comparisons:{" "}
          <Link
            href="/gorgias-vs-smartsupp"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs Smartsupp
          </Link>{" "}
          ·{" "}
          <Link
            href="/gorgias-vs-helpdesk"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs HelpDesk
          </Link>{" "}
          ·{" "}
          <Link
            href="/livechat-vs-smartsupp"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            LiveChat vs Smartsupp
          </Link>
          . The{" "}
          <Link
            href="/blog/001-gorgias-double-billing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            double-billing breakdown
          </Link>{" "}
          shows how the Gorgias meters stack in a peak month.
        </p>
      </section>

      <p className="mt-14 border-t border-line pt-6 text-xs leading-6 text-muted">
        Method note: every figure on this page is generated from the public
        pricing catalog (verified {catalog.verifiedAt}) by the same model as
        the calculator. Modeled differences are not savings promises, and no
        figure here is a vendor quote. Last verified: {catalog.verifiedAt}{" "}
        (catalog verification month).
      </p>
    </article>
  );
}
