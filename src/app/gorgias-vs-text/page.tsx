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
const pageUrl = `${siteUrl}/gorgias-vs-text`;
const PAGE_SUB_ID = "gorgias-vs-text";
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
  title: "Gorgias vs Text",
  description:
    "Gorgias vs Text modeled on one scenario: a per-ticket helpdesk against the per-seat messaging platform whose unified pricing also powers LiveChat and HelpDesk.",
  alternates: {
    canonical: "/gorgias-vs-text",
  },
  openGraph: {
    type: "website",
    url: "/gorgias-vs-text",
    title: "Gorgias vs Text | SupportMargin",
    description:
      "Ticket meters vs per-seat platform pricing with AI resolution packs, modeled on the same scenario, using public pricing verified 2026-11.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Gorgias vs Text | SupportMargin",
    description:
      "Per-ticket helpdesk vs per-seat platform, modeled side by side.",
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

export default function GorgiasVsTextPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const growthInputs = { ...inputs, tickets: 3000, seats: 5 };
  const lowAiInputs = { ...inputs, aiRate: 10 };

  const defaultMonthly = computeScenario(inputs, assumptions, "monthly");
  const defaultAnnual = computeScenario(inputs, assumptions, "annual");
  const growthMonthly = computeScenario(growthInputs, assumptions, "monthly");
  const growthAnnual = computeScenario(growthInputs, assumptions, "annual");
  const lowAiMonthly = computeScenario(lowAiInputs, assumptions, "monthly");

  const gorgiasMeta = getProductDisplayMeta("gorgias");
  const textMeta = getProductDisplayMeta("text");
  const text = catalog.products.text;
  const gorgiasTiers = catalog.products.gorgias.tiers;

  const gDefault = totalFor("gorgias", defaultMonthly);
  const gDefaultAnnual = totalFor("gorgias", defaultAnnual);
  const gGrowth = totalFor("gorgias", growthMonthly);
  const tDefault = totalFor("text", defaultMonthly);
  const tDefaultAnnual = totalFor("text", defaultAnnual);
  const tGrowth = totalFor("text", growthMonthly);
  const tLowAi = totalFor("text", lowAiMonthly);

  const answerCapsule = `On one shared scenario — ${inputs.tickets.toLocaleString("en-US")} tickets a month, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats — the Gorgias-style baseline models at ${usd.format(gDefault)} per month on monthly billing, against ${usd.format(tDefault)} for Text. Text is the platform record behind this site's whole Text-family pricing: its unified per-seat plans, with ${text.ticketAllowance} tickets and AI resolutions bought in packs beyond a small included allowance, are the same record LiveChat and HelpDesk are priced from. Comparing Gorgias with Text is therefore comparing a per-ticket helpdesk with the pricing platform half this catalog runs on. At ${growthInputs.tickets.toLocaleString("en-US")} tickets and ${growthInputs.seats} seats the two model at ${usd.format(gGrowth)} and ${usd.format(tGrowth)}. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "Why does Text appear in so many comparisons on this site?",
      answer:
        "Because its pricing record is load-bearing. In our catalog, Text publishes the unified per-seat pricing that LiveChat now uses and that HelpDesk reuses outright, so the Text record is the source three of the five modeled alternatives are priced from. This page models the platform record itself; the LiveChat and HelpDesk pages and comparisons model the products built on it.",
    },
    {
      question: "How is Text's total composed at the default scenario?",
      answer: `Mostly AI packs. Text's plans are ${text.plans.essential.label} at ${usd.format(text.plans.essential.monthlySeatRate)} per seat with ${text.plans.essential.includedAiResolutions} AI resolutions included, and ${text.plans.growth.label} at ${usd.format(text.plans.growth.monthlySeatRate)} per seat with ${text.plans.growth.includedAiResolutions} included; beyond the allowance, resolutions cost ${usdRate.format(text.aiPacks.rate)} per pack of ${text.aiPacks.size}. The default scenario's ${defaultMonthly.aiResolutions} AI resolutions push the model to ${text.plans.growth.label} — its larger allowance makes it cheaper overall despite the higher seat rate — and the packs on top bring the total to ${usd.format(tDefault)}.`,
    },
    {
      question: "Does ticket volume change the Text bill?",
      answer: `Not directly. The record lists tickets as ${text.ticketAllowance} per seat, so volume alone does not move the total; seats and AI resolution volume do. That is the structural opposite of the Gorgias baseline, where tickets above the tier allowance are billed per ticket and the total climbs with every busy month. A store can triple its ticket volume on Text and pay the same, provided headcount and AI resolutions stay put.`,
    },
    {
      question: "When does the cheaper Essential plan actually win?",
      answer: `When AI volume is low. At a ${lowAiInputs.aiRate}% AI resolution rate on the same ${inputs.tickets.toLocaleString("en-US")} tickets and ${inputs.seats} seats, Text models at ${usd.format(tLowAi)} per month with ${text.plans.essential.label} selected, because few packs are needed beyond its ${text.plans.essential.includedAiResolutions} included resolutions. As the AI rate climbs, the pack count eventually makes ${text.plans.growth.label}'s larger allowance the cheaper route — the model switches plans automatically, and the crossover is an AI-rate question, not a seat question.`,
    },
    {
      question: "Text or HelpDesk, if the price is identical?",
      answer:
        "On price, there is nothing to choose in this catalog: HelpDesk reuses Text's unified pricing, so the two model identical totals at every scenario. The choice is product fit — HelpDesk is positioned as the simple shared inbox for lean teams, while Text is the broader messaging platform record the pricing is drawn from. Our Gorgias vs HelpDesk page works through the inbox-side comparison; this page works through the platform record itself.",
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
        name: "Gorgias vs Text",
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
          Head-to-head / Gorgias vs Text
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Gorgias vs Text: per-ticket helpdesk vs per-seat platform pricing
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          Gorgias is a helpdesk that meters tickets and AI resolutions. Text
          is the messaging platform whose unified per-seat pricing — seats,
          unlimited tickets, AI resolution packs — also sits underneath
          LiveChat and HelpDesk in this catalog. This page models the two
          records on the same tickets, AI rate and seats.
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
                  Text
                  <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                    {detailFor("text", defaultMonthly)}
                  </span>
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {text.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(tDefault)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(tDefaultAnnual)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(tGrowth)}
                </td>
                <td className="py-4 text-right font-mono">
                  {usd.format(totalFor("text", growthAnnual))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          At the default scenario the modeled difference is{" "}
          {usd.format(gDefault - tDefault)} per month on monthly billing.
          Both totals are mostly AI charges at this AI rate — Gorgias meters
          them per resolution, Text sells them in packs — which is why the
          billing section below matters more than the gap itself.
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
              Text: seats plus AI resolution packs
            </h3>
            <p className="mt-2 text-sm leading-7 text-muted">{text.notes}</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                    <th className="py-2 pr-4 font-medium">Plan</th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Monthly / seat
                    </th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Annual / seat
                    </th>
                    <th className="py-2 text-right font-medium">
                      AI resolutions incl.
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-line">
                    <td className="py-3 pr-4 font-medium">
                      {text.plans.essential.label}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">
                      {usd.format(text.plans.essential.monthlySeatRate)}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">
                      {usd.format(text.plans.essential.annualSeatRate)}
                    </td>
                    <td className="py-3 text-right font-mono">
                      {text.plans.essential.includedAiResolutions}
                    </td>
                  </tr>
                  <tr className="border-b border-line">
                    <td className="py-3 pr-4 font-medium">
                      {text.plans.growth.label}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">
                      {usd.format(text.plans.growth.monthlySeatRate)}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">
                      {usd.format(text.plans.growth.annualSeatRate)}
                    </td>
                    <td className="py-3 text-right font-mono">
                      {text.plans.growth.includedAiResolutions}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs leading-6 text-muted">
              Beyond the included allowance, AI resolutions are bought in
              packs of {text.aiPacks.size} at {usdRate.format(text.aiPacks.rate)}{" "}
              per pack, the same rate on both billing cycles in this record.
              Tickets are recorded as {text.ticketAllowance} per seat. The
              model prices both plans and selects the cheaper for each
              scenario.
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
            <h3 className="font-serif text-lg">Choose Text if…</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Best for:</span>{" "}
              {textMeta.bestFor}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {textMeta.tradeoffNote}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              A poor fit, on the structure recorded here: a team that expects
              its AI resolution volume to grow fast on a fixed seat count —
              its bill grows through the pack line, and the growth is easy to
              underestimate from the headline seat rate.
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
            Switching from Gorgias to Text changes what you forecast: not
            tickets, but seats and AI resolutions. Take your current AI
            resolution count from your Gorgias invoices and run it through
            the pack math before comparing totals — at the default scenario
            that single input is worth more than the seat rate difference
            between the two Text plans.
          </p>
          <p>
            Price the workflow change honestly: the catalog records
            Text&apos;s Shopify sidebar refund and order-edit workflows as
            less deep than Gorgias&apos;s, so list the order actions your
            agents perform daily and verify each has an acceptable path.
            Export ticket history, macros and customer records before the
            trial ends, run both inboxes in parallel through a peak period,
            and time the switch against the renewal terms of the plan you
            are leaving.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Gorgias vs Text FAQ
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
            <h3 className="font-serif text-lg">Text</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              Modeled default: {usd.format(tDefault)} per month.{" "}
              {detailFor("text", defaultMonthly)}.
            </p>
            <div className="mt-auto pt-5">
              <VendorCta affiliateKey="text" />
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
              href="/text-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Text pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The unified per-seat record, the AI pack math and the
              Essential–Growth break-even behind this page.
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
            href="/gorgias-vs-helpdesk"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs HelpDesk
          </Link>{" "}
          ·{" "}
          <Link
            href="/livechat-vs-helpdesk"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            LiveChat vs HelpDesk
          </Link>{" "}
          ·{" "}
          <Link
            href="/gorgias-vs-livechat"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs LiveChat
          </Link>
          .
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
