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
const pageUrl = `${siteUrl}/gorgias-vs-smartsupp`;
const PAGE_SUB_ID = "gorgias-vs-smartsupp";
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
  title: "Gorgias vs Smartsupp",
  description:
    "Gorgias vs Smartsupp modeled on one scenario: ticket and AI-resolution meters against fixed seat plans with optional AI chat packs, at two team sizes.",
  alternates: {
    canonical: "/gorgias-vs-smartsupp",
  },
  openGraph: {
    type: "website",
    url: "/gorgias-vs-smartsupp",
    title: "Gorgias vs Smartsupp | SupportMargin",
    description:
      "Usage meters vs seat plans with AI packs, modeled on the same tickets, AI rate and seats, using public pricing verified 2026-11.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Gorgias vs Smartsupp | SupportMargin",
    description:
      "Ticket meters vs fixed seat plans, modeled side by side.",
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

export default function GorgiasVsSmartsuppPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const growthInputs = { ...inputs, tickets: 3000, seats: 5 };

  const defaultMonthly = computeScenario(inputs, assumptions, "monthly");
  const defaultAnnual = computeScenario(inputs, assumptions, "annual");
  const growthMonthly = computeScenario(growthInputs, assumptions, "monthly");
  const growthAnnual = computeScenario(growthInputs, assumptions, "annual");

  const gorgiasMeta = getProductDisplayMeta("gorgias");
  const smartsuppMeta = getProductDisplayMeta("smartsupp");
  const smartsupp = catalog.products.smartsupp;
  const gorgiasTiers = catalog.products.gorgias.tiers;

  const gDefault = totalFor("gorgias", defaultMonthly);
  const gDefaultAnnual = totalFor("gorgias", defaultAnnual);
  const gGrowth = totalFor("gorgias", growthMonthly);
  const sDefault = totalFor("smartsupp", defaultMonthly);
  const sDefaultAnnual = totalFor("smartsupp", defaultAnnual);
  const sGrowth = totalFor("smartsupp", growthMonthly);

  const answerCapsule = `On one shared scenario — ${inputs.tickets.toLocaleString("en-US")} tickets a month, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats — the Gorgias-style baseline models at ${usd.format(gDefault)} per month on monthly billing, against ${usd.format(sDefault)} for Smartsupp. Smartsupp is the hybrid in this catalog: a fixed seat plan with unlimited human chats, plus AI bought in packs of ${smartsupp.aiPacks.size} chats. Its base does not move with ticket volume; only the pack count follows AI usage. At ${growthInputs.tickets.toLocaleString("en-US")} tickets and ${growthInputs.seats} seats the same structures model at ${usd.format(gGrowth)} and ${usd.format(sGrowth)}. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "Which is cheaper at 1,000 tickets and 2 seats?",
      answer: `Smartsupp, in the model: ${usd.format(sDefault)} per month on monthly billing (${usd.format(sDefaultAnnual)} on annual billing) against ${usd.format(gDefault)} (${usd.format(gDefaultAnnual)} annual) for the Gorgias-style baseline. The Smartsupp total is a ${smartsupp.seatPlans.plus.label} seat plan plus modeled ${smartsupp.aiPacks.label}s for the scenario's ${defaultMonthly.aiResolutions} AI chats; the Gorgias total is a tier rate plus ticket overage plus per-resolution AI charges. The structures, not a headline discount, produce the gap.`,
    },
    {
      question: "How does Smartsupp charge for AI, if not per resolution?",
      answer: `In packs. The catalog records the ${smartsupp.aiPacks.label} at ${usd.format(smartsupp.aiPacks.monthlyRate)} per ${smartsupp.aiPacks.size} AI chats on monthly billing (${usd.format(smartsupp.aiPacks.annualRate)} on annual billing), bought in whole packs. The default scenario's ${defaultMonthly.aiResolutions} AI chats therefore cost ${Math.ceil(defaultMonthly.aiResolutions / smartsupp.aiPacks.size)} packs. A pack is a coarser unit than a per-resolution meter — you pay for the whole pack whether or not every chat in it is used — but the count is knowable in advance in a way a meter is not.`,
    },
    {
      question: "What does unlimited human chats do to the comparison?",
      answer:
        "It removes the ticket meter from the human side entirely. In the Smartsupp model, doubling human-handled chats at the same seat count changes nothing; in the Gorgias model, every ticket above the tier allowance is billed per ticket. That is why the growth scenario widens the gap: the Gorgias total climbs with volume while the Smartsupp seat base stays fixed and only its AI pack count grows.",
    },
    {
      question: "When does the Gorgias premium make sense anyway?",
      answer: `When the work is Shopify order work. The catalog records Gorgias's strength as the deepest Shopify sidebar order integration — refunds, order edits and AI resolution inside one helpdesk — and Smartsupp's trade-off as shallower Shopify sidebar order actions. A team that performs those actions all day is not buying a chat tool with the Gorgias total; it is buying the workflow, and the modeled ${usd.format(gDefault - sDefault)} monthly gap at the default scenario is the price of keeping it.`,
    },
    {
      question: "Which bill is more predictable in a peak month?",
      answer: `Smartsupp's, with one moving part. The seat plan is fixed, so a peak month changes only the AI pack count — a step, not a slope. The Gorgias-style bill has two slopes at once in a peak month: ticket overage and AI charges rise together, which is exactly the stacking our double-billing breakdown audits. Predictability here is a property of the billing model, not of either vendor's intentions.`,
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
        name: "Gorgias vs Smartsupp",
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
          Head-to-head / Gorgias vs Smartsupp
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Gorgias vs Smartsupp: usage meters vs seat plans with AI packs
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          Gorgias bills for volume twice — per ticket above an allowance and
          per AI resolution. Smartsupp bills for seats on a fixed plan with
          unlimited human chats, and sells AI separately in packs. This page
          models both on the same tickets, AI rate and seats, from the same
          public pricing catalog.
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
                  Smartsupp
                  <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                    {detailFor("smartsupp", defaultMonthly)}
                  </span>
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {smartsupp.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(sDefault)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(sDefaultAnnual)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(sGrowth)}
                </td>
                <td className="py-4 text-right font-mono">
                  {usd.format(totalFor("smartsupp", growthAnnual))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          At the default scenario the modeled difference is{" "}
          {usd.format(gDefault - sDefault)} per month on monthly billing —
          the price of the Gorgias workflow depth described below, not a
          savings promise.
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
              annual billing) — an editable assumption in the calculator.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-lg">
              Smartsupp: seat plan plus AI packs
            </h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              {smartsupp.notes}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                    <th className="py-2 pr-4 font-medium">Seat plan</th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Max seats
                    </th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Monthly
                    </th>
                    <th className="py-2 text-right font-medium">
                      Annual / mo
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      smartsupp.seatPlans.solo,
                      smartsupp.seatPlans.plus,
                      smartsupp.seatPlans.expert,
                    ] as const
                  ).map((plan) => (
                    <tr key={plan.label} className="border-b border-line">
                      <td className="py-3 pr-4 font-medium">{plan.label}</td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {plan.maxSeats}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {usd.format(plan.monthlyRate)}
                      </td>
                      <td className="py-3 text-right font-mono">
                        {usd.format(plan.annualRate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs leading-6 text-muted">
              Seats beyond the {smartsupp.seatPlans.expert.label} plan&apos;s
              cap are modeled at{" "}
              {usd.format(smartsupp.seatPlans.expert.extraSeatMonthlyRate)}{" "}
              per extra seat on monthly billing. The {smartsupp.aiPacks.label}{" "}
              adds {usd.format(smartsupp.aiPacks.monthlyRate)} per{" "}
              {smartsupp.aiPacks.size} AI chats (
              {usd.format(smartsupp.aiPacks.annualRate)} on annual billing).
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
          </div>
          <div className="border-t border-line pt-5">
            <h3 className="font-serif text-lg">Choose Smartsupp if…</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Best for:</span>{" "}
              {smartsuppMeta.bestFor}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {smartsuppMeta.tradeoffNote}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              A poor fit, on the structure recorded here: a store whose
              support work is mostly in-sidebar Shopify order actions, since
              the catalog rates that depth below Gorgias — the savings would
              be spent on workarounds.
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
            Leaving Gorgias for Smartsupp trades two usage meters for a seat
            plan plus an AI pack count. Before comparing totals, work out
            which Smartsupp seat plan your headcount lands in and how many
            AI packs your current AI chat volume consumes — those two
            numbers, not the headline plan price, are the real Smartsupp
            total.
          </p>
          <p>
            Audit your sidebar habits before the trial: list the Shopify
            order actions your agents perform inside Gorgias daily, and
            verify each has an acceptable path in the new tool, because the
            catalog records Smartsupp&apos;s sidebar order actions as
            shallower. Export ticket history, macros and customer records,
            run both inboxes in parallel through a peak period, and time the
            switch against the renewal terms of the plan you are leaving.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Gorgias vs Smartsupp FAQ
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
            <h3 className="font-serif text-lg">Smartsupp</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              Modeled default: {usd.format(sDefault)} per month.{" "}
              {detailFor("smartsupp", defaultMonthly)}.
            </p>
            <div className="mt-auto pt-5">
              <VendorCta affiliateKey="smartsupp" />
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
              rate and seats.
            </p>
          </div>
          <div className="border border-line p-5">
            <Link
              href="/smartsupp-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Smartsupp pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The seat plans and Mira AI packs behind the Smartsupp total on
              this page.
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
            href="/gorgias-vs-livechat"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs LiveChat
          </Link>{" "}
          ·{" "}
          <Link
            href="/livechat-vs-smartsupp"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            LiveChat vs Smartsupp
          </Link>{" "}
          ·{" "}
          <Link
            href="/gorgias-vs-helpdesk"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs HelpDesk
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
