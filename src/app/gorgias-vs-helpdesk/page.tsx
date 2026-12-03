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
const pageUrl = `${siteUrl}/gorgias-vs-helpdesk`;
const PAGE_SUB_ID = "gorgias-vs-helpdesk";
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
  title: "Gorgias vs HelpDesk",
  description:
    "Gorgias vs HelpDesk modeled on one scenario: per-ticket billing against Text's unified per-seat pricing with AI resolution packs, at two team sizes.",
  alternates: {
    canonical: "/gorgias-vs-helpdesk",
  },
  openGraph: {
    type: "website",
    url: "/gorgias-vs-helpdesk",
    title: "Gorgias vs HelpDesk | SupportMargin",
    description:
      "Ticket meters vs unified per-seat pricing with AI packs, modeled on the same tickets, AI rate and seats, using public pricing verified 2026-11.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Gorgias vs HelpDesk | SupportMargin",
    description:
      "Per-ticket billing vs per-seat pricing with AI packs, modeled.",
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

export default function GorgiasVsHelpDeskPage() {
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
  const helpdeskMeta = getProductDisplayMeta("helpdesk");
  const text = catalog.products.text;
  const gorgiasTiers = catalog.products.gorgias.tiers;

  const gDefault = totalFor("gorgias", defaultMonthly);
  const gDefaultAnnual = totalFor("gorgias", defaultAnnual);
  const gGrowth = totalFor("gorgias", growthMonthly);
  const hDefault = totalFor("helpdesk", defaultMonthly);
  const hDefaultAnnual = totalFor("helpdesk", defaultAnnual);
  const hGrowth = totalFor("helpdesk", growthMonthly);
  const hLowAi = totalFor("helpdesk", lowAiMonthly);
  const gLowAi = totalFor("gorgias", lowAiMonthly);

  const answerCapsule = `On one shared scenario — ${inputs.tickets.toLocaleString("en-US")} tickets a month, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats — the Gorgias-style baseline models at ${usd.format(gDefault)} per month on monthly billing, against ${usd.format(hDefault)} for HelpDesk. HelpDesk's headline is per-seat pricing, but read its total carefully: it is seats plus AI resolution packs, because HelpDesk shares Text's unified pricing, where only a small AI allowance is included per plan and the rest is bought in packs of ${text.aiPacks.size}. At the default AI rate, the packs — not the seats — are most of HelpDesk's bill. At ${growthInputs.tickets.toLocaleString("en-US")} tickets and ${growthInputs.seats} seats the two model at ${usd.format(gGrowth)} and ${usd.format(hGrowth)}. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "Why isn't HelpDesk's total just seats × the seat rate?",
      answer: `Because of the AI packs. HelpDesk shares Text's unified pricing in our catalog: ${text.plans.essential.label} is ${usd.format(text.plans.essential.monthlySeatRate)} per seat with ${text.plans.essential.includedAiResolutions} AI resolutions included, ${text.plans.growth.label} is ${usd.format(text.plans.growth.monthlySeatRate)} per seat with ${text.plans.growth.includedAiResolutions} included, and resolutions beyond the allowance cost ${usdRate.format(text.aiPacks.rate)} per pack of ${text.aiPacks.size}. The default scenario has ${defaultMonthly.aiResolutions} AI resolutions, so most of the ${usd.format(hDefault)} total is packs. The model prices both plans and selects the cheaper — at this AI rate, ${text.plans.growth.label}, because its larger included allowance offsets its higher seat rate.`,
    },
    {
      question: "Is HelpDesk priced the same as Text?",
      answer:
        "In this catalog, identically: HelpDesk's record reuses Text's unified pricing rather than carrying a separate price list, so the two model the same total at every scenario on this site. The products are positioned differently — HelpDesk for lean teams that want a simple shared inbox — but on price there is nothing to choose between them. Our Text pricing page models the platform record itself.",
    },
    {
      question: "What happens to HelpDesk's total at a low AI rate?",
      answer: `It falls sharply. At a ${lowAiInputs.aiRate}% AI resolution rate on the same ${inputs.tickets.toLocaleString("en-US")} tickets and ${inputs.seats} seats, HelpDesk models at ${usd.format(hLowAi)} per month — the ${text.plans.essential.label} plan wins at that rate, because few packs are needed — while the Gorgias-style baseline models at ${usd.format(gLowAi)}. HelpDesk's bill is therefore an AI-adoption bill in disguise: the more support you automate through it, the more packs you buy.`,
    },
    {
      question: "What does Gorgias charge for that HelpDesk does not?",
      answer:
        "Tickets. The shared Text record behind HelpDesk records unlimited tickets per seat, so ticket volume alone never raises the HelpDesk total. The Gorgias-style baseline meters every ticket above the tier allowance at the tier's overage rate, on top of its own per-resolution AI charge. The two products both end up metering AI — Gorgias per resolution, HelpDesk per pack — but only Gorgias also meters the human-handled remainder.",
    },
    {
      question: "Which is the safer budget for a growing team?",
      answer: `Neither is fixed, but they vary on different axes. HelpDesk's total moves with seats and AI resolution volume; the Gorgias total moves with tickets and AI resolutions. At the growth scenario — ${growthInputs.tickets.toLocaleString("en-US")} tickets, ${growthInputs.seats} seats — they model at ${usd.format(hGrowth)} and ${usd.format(gGrowth)}. A team whose AI rate will rise should model the pack line carefully; a team whose ticket volume will spike should model the overage line. The calculator lets you move both axes independently.`,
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
        name: "Gorgias vs HelpDesk",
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
          Head-to-head / Gorgias vs HelpDesk
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Gorgias vs HelpDesk: ticket billing vs unified per-seat pricing
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          Gorgias meters tickets and AI resolutions inside a helpdesk.
          HelpDesk prices per seat under Text&apos;s unified pricing — with
          AI resolutions included only up to a small allowance, then sold in
          packs. This page models both on the same tickets, AI rate and
          seats, from the same public pricing catalog, and shows where each
          total actually comes from.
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
                  HelpDesk (Text pricing)
                  <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                    {detailFor("helpdesk", defaultMonthly)}
                  </span>
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {catalog.products.helpdesk.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(hDefault)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(hDefaultAnnual)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(hGrowth)}
                </td>
                <td className="py-4 text-right font-mono">
                  {usd.format(totalFor("helpdesk", growthAnnual))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          At the default scenario the modeled difference is{" "}
          {usd.format(gDefault - hDefault)} per month on monthly billing.
          Note what composes each side before treating it as a verdict: the
          next section takes both totals apart.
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
              HelpDesk: Text&apos;s unified record
            </h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              {catalog.products.helpdesk.notes} {text.notes}
            </p>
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
              per pack. Tickets are recorded as {text.ticketAllowance} per
              seat. The model prices both plans and selects the cheaper for
              each scenario.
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
            <h3 className="font-serif text-lg">Choose HelpDesk if…</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Best for:</span>{" "}
              {helpdeskMeta.bestFor}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {helpdeskMeta.tradeoffNote}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              A poor fit, on the structure recorded here: a team planning to
              push its AI resolution rate high on a small seat count — the
              pack line, not the seat line, will set its bill, and it should
              be modeled before signing, not discovered after.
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
            The budgeting habit has to change with the vendor. Under Gorgias
            you forecast tickets; under HelpDesk you forecast seats and AI
            resolutions, because those are the two quantities its total is
            built from. Pull your current AI resolution count from your
            Gorgias invoices before comparing — it is the input that decides
            which HelpDesk plan the model selects and how many packs you
            would buy.
          </p>
          <p>
            The workflow cost is the sidebar: the catalog records HelpDesk
            with less one-click refund depth in the Shopify sidebar than
            Gorgias, so list the order actions your agents perform daily and
            verify each has an acceptable path. Export ticket history,
            macros and customer records before the trial ends, run both
            inboxes in parallel through a peak period, and time the switch
            against the renewal terms of the plan you are leaving.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Gorgias vs HelpDesk FAQ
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
            <h3 className="font-serif text-lg">HelpDesk</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              Modeled default: {usd.format(hDefault)} per month.{" "}
              {detailFor("helpdesk", defaultMonthly)}.
            </p>
            <div className="mt-auto pt-5">
              <VendorCta affiliateKey="helpdesk" />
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
              rate and seats — the AI rate moves the HelpDesk total most.
            </p>
          </div>
          <div className="border border-line p-5">
            <Link
              href="/helpdesk-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              HelpDesk pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The unified per-seat record and AI pack math behind the
              HelpDesk total on this page.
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
            href="/gorgias-vs-text"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs Text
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
