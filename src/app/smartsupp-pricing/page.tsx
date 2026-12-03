import type { Metadata } from "next";
import Link from "next/link";
import AffiliateNotice from "@/components/affiliate-notice";
import JsonLd from "@/components/json-ld";
import { getAffiliateUrl } from "@/config/affiliates";
import {
  calculateSmartsupp,
  computeScenario,
  getDefaultAssumptions,
  getDefaultInputs,
  getProductDisplayMeta,
  PRICING_LABEL,
  pricingCatalog,
  type ScenarioInputs,
} from "@/lib/pricing/engine";

const catalog = pricingCatalog;
const product = catalog.products.smartsupp;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/smartsupp-pricing`;
const PAGE_SUB_ID = "smartsupp-pricing";
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});
export const metadata: Metadata = {
  title: "Smartsupp pricing",
  description:
    "Smartsupp pricing broken down: the three seat plans, the Mira AI pack meter, upgrade triggers at each seat cap, and modeled totals for small e-commerce teams.",
  alternates: {
    canonical: "/smartsupp-pricing",
  },
  openGraph: {
    type: "website",
    url: "/smartsupp-pricing",
    title: "Smartsupp pricing | SupportMargin",
    description:
      "Smartsupp's seat plans and Mira AI packs modeled for 1–5 person Shopify and DTC support teams.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Smartsupp pricing | SupportMargin",
    description:
      "Smartsupp seat plans and AI packs, broken down and modeled.",
  },
};

const teamSizes: Array<{
  label: string;
  tickets: number;
  seats: number;
}> = [
  { label: "Solo operator", tickets: 300, seats: 1 },
  { label: "Small team (model default)", tickets: 1000, seats: 2 },
  { label: "Growing team", tickets: 3000, seats: 5 },
];

function VendorCta() {
  return (
    <a
      href={getAffiliateUrl("smartsupp", PAGE_SUB_ID)}
      target="_blank"
      rel="sponsored nofollow noopener"
      className="inline-flex items-center gap-1.5 border border-accent px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-accent hover:bg-highlight"
    >
      Review on vendor site
      <span aria-hidden="true">↗</span>
    </a>
  );
}

export default function SmartsuppPricingPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const monthlyScenario = computeScenario(inputs, assumptions, "monthly");
  const annualScenario = computeScenario(inputs, assumptions, "annual");
  const card = monthlyScenario.comparisons.find((c) => c.key === "smartsupp");
  const annualCard = annualScenario.comparisons.find(
    (c) => c.key === "smartsupp",
  );
  const gorgias = monthlyScenario.gorgias;
  const meta = getProductDisplayMeta("smartsupp");
  const { solo, plus, expert } = product.seatPlans;
  const packs = product.aiPacks;
  const defaultPacks = Math.ceil(monthlyScenario.aiResolutions / packs.size);
  const defaultResult = calculateSmartsupp(
    inputs.seats,
    monthlyScenario.aiResolutions,
    false,
  );

  const teamRows = teamSizes.map((size) => {
    const scenarioInputs: ScenarioInputs = {
      ...inputs,
      tickets: size.tickets,
      seats: size.seats,
    };
    const monthly = computeScenario(scenarioInputs, assumptions, "monthly");
    const annual = computeScenario(scenarioInputs, assumptions, "annual");
    return {
      ...size,
      vendorMonthly: monthly.comparisons.find((c) => c.key === "smartsupp")
        ?.monthly,
      vendorAnnual: annual.comparisons.find((c) => c.key === "smartsupp")
        ?.monthly,
      gorgiasMonthly: monthly.gorgias.monthly,
      gorgiasAnnual: annual.gorgias.monthly,
    };
  });

  const answerCapsule = `Smartsupp bills a fixed seat plan plus optional AI packs: the recorded plans run from ${usd.format(solo.monthlyRate)} a month for one seat to ${usd.format(expert.monthlyRate)} for up to ${expert.maxSeats} seats on monthly billing, and the ${packs.label} adds ${usd.format(packs.monthlyRate)} per ${packs.size} AI chats. In our default model (${inputs.tickets.toLocaleString("en-US")} tickets, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats), Smartsupp totals ${card ? usd.format(card.monthly) : "—"} per month on monthly billing and ${annualCard ? usd.format(annualCard.monthly) : "—"} on annual billing — the lowest modeled total in our comparison set. Figures are illustrative modeled estimates verified ${catalog.verifiedAt}; verify live pricing on the vendor site.`;

  const faqItems = [
    {
      question: "How much does Smartsupp cost a small team per month?",
      answer: `In our default scenario (${inputs.tickets.toLocaleString("en-US")} tickets, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats), Smartsupp models at ${card ? usd.format(card.monthly) : "—"} per month on monthly billing and ${annualCard ? usd.format(annualCard.monthly) : "—"} on annual billing. The monthly figure is the ${plus.label} seat plan at ${usd.format(plus.monthlyRate)} plus ${defaultPacks} ${packs.label}s at ${usd.format(packs.monthlyRate)} each. These are modeled estimates from public pricing verified ${catalog.verifiedAt}, not quotes.`,
    },
    {
      question: "What does the Mira AI pack add, and how is it counted?",
      answer: `The catalog records the ${packs.label} as a block of ${packs.size} AI chats at ${usd.format(packs.monthlyRate)} on monthly billing and ${usd.format(packs.annualRate)} on annual billing. Our model buys whole packs to cover the scenario's AI resolutions — ${monthlyScenario.aiResolutions.toLocaleString("en-US")} resolutions at the default settings need ${defaultPacks} packs — so the AI line moves in pack-sized steps rather than per resolution.`,
    },
    {
      question: "What happens when a team outgrows its seat plan?",
      answer: `Each recorded plan has a seat cap: ${solo.label} covers ${solo.maxSeats} seat, ${plus.label} up to ${plus.maxSeats}, and ${expert.label} up to ${expert.maxSeats}. Past the ${expert.label} cap, the model adds extra seats at ${usd.format(expert.extraSeatMonthlyRate)} per seat on monthly billing (${usd.format(expert.extraSeatAnnualRate)} annual). Those caps are the upgrade triggers in this pricing structure: headcount, not ticket volume, forces the next plan.`,
    },
    {
      question: "Does a busy month raise the Smartsupp bill?",
      answer:
        "Only through the AI side. Human chats are unlimited in the catalog record, so a volume spike handled by people costs nothing extra; a spike handled by AI consumes more packs. That is a narrower exposure than the Gorgias-style baseline, where both the ticket overage meter and the AI resolution meter rise with the same busy month.",
    },
    {
      question: "Which plan does a solo store land on?",
      answer: `The ${solo.label} plan: ${usd.format(solo.monthlyRate)} per month on monthly billing or ${usd.format(solo.annualRate)} on annual billing for a single seat, before any AI packs. In the modeled solo scenario (${teamSizes[0].tickets} tickets, ${inputs.aiRate}% AI), the total is ${teamRows[0].vendorMonthly !== undefined ? usd.format(teamRows[0].vendorMonthly) : "—"} on monthly billing once the packs for that scenario's AI chats are added.`,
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
        name: "Smartsupp pricing",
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
          Vendor pricing / Smartsupp
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Smartsupp pricing, a seat plan plus AI packs
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          Smartsupp is the low-price end of our comparison set, and its bill
          has two parts: a fixed seat plan with unlimited human chats, and
          optional Mira AI packs bought in blocks. This page separates the
          two, using the same public pricing catalog and model as our
          calculator.
        </p>
      </header>

      <AffiliateNotice className="mt-8 max-w-3xl" />

      <p className="mt-3 max-w-3xl text-xs leading-6 text-muted">
        Verify live pricing on vendor site. All amounts shown are modeled
        estimates from editable assumptions, not verified quotes.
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
        aria-labelledby="plans"
      >
        <h2
          id="plans"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          The seat plans in the catalog
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. Rates below are the plan rates recorded in our
          pricing catalog (verified {catalog.verifiedAt}). {product.notes}
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Plan</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Seats included
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Monthly billing
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Annual billing (per month)
                </th>
                <th className="py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody>
              {[solo, plus, expert].map((plan) => (
                <tr key={plan.label} className="border-b border-line align-top">
                  <td className="py-4 pr-6 font-medium">{plan.label}</td>
                  <td className="py-4 pr-6 text-right font-mono">
                    Up to {plan.maxSeats}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(plan.monthlyRate)}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(plan.annualRate)}
                  </td>
                  <td className="py-4 text-xs leading-6 text-muted">
                    {plan.label === expert.label
                      ? `Extra seats beyond ${expert.maxSeats}: ${usd.format(expert.extraSeatMonthlyRate)} per seat monthly, ${usd.format(expert.extraSeatAnnualRate)} annual.`
                      : "Unlimited human chats in the catalog record."}
                  </td>
                </tr>
              ))}
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-6 font-medium">{packs.label}</td>
                <td className="py-4 pr-6 text-right font-mono">
                  {packs.size} AI chats
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(packs.monthlyRate)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(packs.annualRate)}
                </td>
                <td className="py-4 text-xs leading-6 text-muted">
                  Optional AI add-on, bought in whole packs in the model.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-xs leading-6 text-muted">
          Source: the vendor&apos;s public pricing page as recorded in our{" "}
          <Link
            href="/api/v1/catalog"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            open pricing catalog
          </Link>{" "}
          (verified {catalog.verifiedAt}). The vendor pricing page is linked
          from the catalog record for re-checking.
        </p>
        <div className="mt-6">
          <VendorCta />
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="meters"
      >
        <h2
          id="meters"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          The two parts of the bill
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            The seat plan is chosen by headcount alone: one seat lands on{" "}
            {solo.label}, up to {plus.maxSeats} seats on {plus.label}, up to{" "}
            {expert.maxSeats} on {expert.label}, and beyond that the{" "}
            {expert.label} rate plus a per-seat charge for each additional
            seat. Ticket and chat volume handled by people does not enter
            the calculation — human chats are unlimited in the record — so
            the plan line is fixed for as long as headcount is.
          </p>
          <p>
            The AI line is the only usage-sensitive part. The model covers
            the scenario&apos;s AI resolutions with whole {packs.label}s of{" "}
            {packs.size} chats: the default scenario&apos;s{" "}
            {monthlyScenario.aiResolutions.toLocaleString("en-US")}{" "}
            resolutions take {defaultPacks} packs, which is how the default
            total reaches {usd.format(defaultResult.total)} on monthly
            billing ({defaultResult.detail}). Because packs are bought
            whole, a small rise in AI volume can cost a full extra pack —
            the step is visible in advance, unlike a per-resolution meter,
            but it is a step.
          </p>
          <p>
            The upgrade triggers in this structure are therefore explicit:
            hiring past a plan&apos;s seat cap, and AI volume crossing a
            pack boundary. Both are knowable before they happen, which is
            the property teams are buying at this end of the market.
          </p>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="team-sizes"
      >
        <h2
          id="team-sizes"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Modeled totals at three team sizes
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. Each row holds the AI resolution rate at{" "}
          {inputs.aiRate}% and varies only ticket volume and seats. The
          Gorgias-style baseline is shown on the same scenario for contrast;
          its full breakdown is on the{" "}
          <Link
            href="/gorgias-pricing"
            className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            Gorgias pricing
          </Link>{" "}
          page.
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Team size</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Tickets / month
                </th>
                <th className="py-3 pr-6 text-right font-medium">Seats</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Smartsupp (monthly plan)
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Smartsupp (annual plan)
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Gorgias baseline (monthly plan)
                </th>
                <th className="py-3 text-right font-medium">
                  Gorgias baseline (annual plan)
                </th>
              </tr>
            </thead>
            <tbody>
              {teamRows.map((row) => (
                <tr key={row.label} className="border-b border-line align-top">
                  <td className="py-4 pr-6 font-medium">{row.label}</td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {row.tickets.toLocaleString("en-US")}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {row.seats}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {row.vendorMonthly !== undefined
                      ? usd.format(row.vendorMonthly)
                      : "—"}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {row.vendorAnnual !== undefined
                      ? usd.format(row.vendorAnnual)
                      : "—"}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(row.gorgiasMonthly)}
                  </td>
                  <td className="py-4 text-right font-mono">
                    {usd.format(row.gorgiasAnnual)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          Smartsupp&apos;s total moves between rows only where seats or AI
          pack counts change; the baseline moves with every ticket. Run your
          own figures through the{" "}
          <Link
            href="/gorgias-cost-calculator"
            className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            Gorgias cost calculator
          </Link>{" "}
          to see the same decomposition for your store.
        </p>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="vs-gorgias"
      >
        <h2
          id="vs-gorgias"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Smartsupp next to the Gorgias baseline
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            In the default scenario the modeled baseline is{" "}
            {usd.format(gorgias.monthly)} per month — a tier rate plus{" "}
            {usd.format(gorgias.ticketOverage)} of ticket overage plus{" "}
            {usd.format(gorgias.aiCharges)} of per-resolution AI charges —
            against {card ? usd.format(card.monthly) : "—"} for Smartsupp.
            Most of that gap is the baseline&apos;s ticket meter, which has
            no counterpart here: Smartsupp does not bill human-handled volume
            at all in this record.
          </p>
          <p>
            The counterweight is in the catalog record: {meta.tradeoffNote ?? ""}{" "}
            Our{" "}
            <Link
              href="/gorgias-alternatives"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias alternatives
            </Link>{" "}
            page sets all five modeled replacements side by side, and the{" "}
            <Link
              href="/blog/001-gorgias-double-billing"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              double-billing breakdown
            </Link>{" "}
            shows the peak-month stacking that fixed seat plans avoid by
            construction.
          </p>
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
          Who it fits, who it does not
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          {meta.bestFor ? (
            <p>
              <span className="font-medium text-ink">Best for:</span>{" "}
              {meta.bestFor}
            </p>
          ) : null}
          {meta.tradeoffNote ? (
            <p>
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {meta.tradeoffNote}
            </p>
          ) : null}
          <p>
            A poor fit, on the structure recorded here: teams whose agents
            work inside the Shopify sidebar all day and rely on one-click
            order actions, and teams well past the {expert.label} seat cap
            whose AI volume would stack pack on pack — at that scale the
            per-seat and per-resolution structures modeled elsewhere deserve
            a direct comparison in the calculator before this one is assumed
            cheaper.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Smartsupp pricing FAQ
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
              href="/gorgias-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The tier rates, overage rates and AI charges behind the baseline
              used on this page.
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
              Five modeled replacements on the same scenario, with migration
              trade-offs and a switching checklist.
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-sm leading-7 text-muted">
          Vendor pricing pages in this series:{" "}
          <Link
            href="/gorgias-pricing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias
          </Link>{" "}
          ·{" "}
          <Link
            href="/livechat-pricing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            LiveChat
          </Link>{" "}
          · Smartsupp (this page) ·{" "}
          <Link
            href="/text-pricing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Text
          </Link>{" "}
          ·{" "}
          <Link
            href="/helpdesk-pricing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            HelpDesk
          </Link>{" "}
          ·{" "}
          <Link
            href="/zipchat-pricing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Zipchat AI
          </Link>
          .
        </p>
      </section>

      <p className="mt-14 border-t border-line pt-6 text-xs leading-6 text-muted">
        Method note: figures on this page are generated from the public
        pricing catalog (verified {catalog.verifiedAt}) by the same model as
        the calculator. They are modeled estimates for scenario comparison,
        not vendor quotes, and they inherit every assumption stated above.
        Last verified: {catalog.verifiedAt} (catalog verification month).
      </p>
    </article>
  );
}
