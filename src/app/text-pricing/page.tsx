import type { Metadata } from "next";
import Link from "next/link";
import AffiliateNotice from "@/components/affiliate-notice";
import JsonLd from "@/components/json-ld";
import { getAffiliateUrl } from "@/config/affiliates";
import {
  calculateText,
  computeScenario,
  getDefaultAssumptions,
  getDefaultInputs,
  getProductDisplayMeta,
  PRICING_LABEL,
  pricingCatalog,
  type ScenarioInputs,
} from "@/lib/pricing/engine";

const catalog = pricingCatalog;
const product = catalog.products.text;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/text-pricing`;
const PAGE_SUB_ID = "text-pricing";
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});
const usdPrecise = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const metadata: Metadata = {
  title: "Text pricing",
  description:
    "Text pricing broken down: the two per-seat plans, included AI resolutions, the AI pack rate, and modeled totals for small e-commerce teams on the unified Text-family pricing.",
  alternates: {
    canonical: "/text-pricing",
  },
  openGraph: {
    type: "website",
    url: "/text-pricing",
    title: "Text pricing | SupportMargin",
    description:
      "Text's unified per-seat plans and AI resolution packs modeled for 1–5 person Shopify and DTC support teams.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Text pricing | SupportMargin",
    description: "Text per-seat plans and AI packs, broken down and modeled.",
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
      href={getAffiliateUrl("text", PAGE_SUB_ID)}
      target="_blank"
      rel="sponsored nofollow noopener"
      className="inline-flex items-center gap-1.5 border border-accent px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-accent hover:bg-highlight"
    >
      Review on vendor site
      <span aria-hidden="true">↗</span>
    </a>
  );
}

export default function TextPricingPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const monthlyScenario = computeScenario(inputs, assumptions, "monthly");
  const annualScenario = computeScenario(inputs, assumptions, "annual");
  const card = monthlyScenario.comparisons.find((c) => c.key === "text");
  const annualCard = annualScenario.comparisons.find((c) => c.key === "text");
  const gorgias = monthlyScenario.gorgias;
  const meta = getProductDisplayMeta("text");
  const { essential, growth } = product.plans;
  const packs = product.aiPacks;

  // A low-AI-volume variant of the default scenario, used to show where the
  // Essential/Growth break-even sits. All figures come from the engine.
  const lowAiInputs: ScenarioInputs = { ...inputs, aiRate: 10 };
  const lowAiScenario = computeScenario(lowAiInputs, assumptions, "monthly");
  const lowAiCard = lowAiScenario.comparisons.find((c) => c.key === "text");
  const lowAiEssential = calculateText(
    inputs.seats,
    lowAiScenario.aiResolutions,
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
      vendorMonthly: monthly.comparisons.find((c) => c.key === "text")
        ?.monthly,
      vendorAnnual: annual.comparisons.find((c) => c.key === "text")
        ?.monthly,
      gorgiasMonthly: monthly.gorgias.monthly,
      gorgiasAnnual: annual.gorgias.monthly,
    };
  });

  const answerCapsule = `Text bills per seat with an AI pack meter on top: Essential is ${usd.format(essential.monthlySeatRate)} per seat on monthly billing (${usd.format(essential.annualSeatRate)} annual) with ${essential.includedAiResolutions} AI resolutions included, Growth is ${usd.format(growth.monthlySeatRate)} per seat (${usd.format(growth.annualSeatRate)} annual) with ${growth.includedAiResolutions} included, and extra AI resolutions come in packs of ${packs.size} at ${usdPrecise.format(packs.rate)}. Tickets are unlimited in the record. In our default model (${inputs.tickets.toLocaleString("en-US")} tickets, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats), Text totals ${card ? usd.format(card.monthly) : "—"} per month on monthly billing and ${annualCard ? usd.format(annualCard.monthly) : "—"} on annual billing. Figures are illustrative modeled estimates verified ${catalog.verifiedAt}; verify live pricing on the vendor site.`;

  const faqItems = [
    {
      question: "How much does Text cost a small team per month?",
      answer: `In our default scenario (${inputs.tickets.toLocaleString("en-US")} tickets, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats), Text models at ${card ? usd.format(card.monthly) : "—"} per month on monthly billing and ${annualCard ? usd.format(annualCard.monthly) : "—"} on annual billing (${card?.detail ?? ""}). Most of that total is AI packs, not seats: at this AI volume the resolutions beyond the plan's included allowance dominate the bill. These are modeled estimates from public pricing verified ${catalog.verifiedAt}, not quotes.`,
    },
    {
      question: "When does Growth beat Essential?",
      answer: `When AI volume is high enough that Essential's pack purchases outweigh its lower seat rate. At a ${lowAiInputs.aiRate}% AI resolution rate on the default volume, the model totals ${lowAiCard ? usd.format(lowAiCard.monthly) : "—"} with Essential selected (${lowAiEssential.detail}); at the default ${inputs.aiRate}% rate, Growth's ${growth.includedAiResolutions} included resolutions make it the cheaper selection at ${card ? usd.format(card.monthly) : "—"}. The break-even is a function of AI resolutions per seat, and the calculator re-runs it for your figures.`,
    },
    {
      question: "How are extra AI resolutions billed?",
      answer: `In packs of ${packs.size} at ${usdPrecise.format(packs.rate)} per pack, applied to resolutions beyond the plan's included allowance (${essential.includedAiResolutions} on Essential, ${growth.includedAiResolutions} on Growth). The model uses the same pack rate on monthly and annual billing; only the per-seat rates differ between the two cycles in this record.`,
    },
    {
      question: "Are tickets really unlimited?",
      answer:
        "That is what the catalog record states: the ticket allowance is unlimited, so ticket volume alone never raises the Text bill in this model. What scales is seats and AI resolutions. That makes Text's exposure the mirror image of the Gorgias-style baseline, where tickets are the meter and seats are included.",
    },
    {
      question: "Is HelpDesk priced the same as Text?",
      answer:
        "Yes, in this catalog: HelpDesk shares Text's unified pricing and reuses this price record, so the two model identical totals at every scenario. The products are positioned differently — the shared-inbox framing is covered on our HelpDesk pricing page — but there is no price difference to model.",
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
        name: "Text pricing",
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
          Vendor pricing / Text
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Text pricing, seats plus an AI pack meter
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          Text is the platform record behind the Text family&apos;s unified
          pricing — the same price record our catalog applies to HelpDesk
          and, in adapted form, to LiveChat. The bill has two parts: a
          per-seat rate with unlimited tickets, and AI resolution packs
          bought beyond a per-plan allowance. This page separates them,
          using the same catalog and model as our calculator.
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
          The plans in the catalog
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. Rates below are recorded in our pricing catalog
          (verified {catalog.verifiedAt}). {product.notes}
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Plan</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Monthly billing (per seat)
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Annual billing (per seat / month)
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  AI resolutions included
                </th>
                <th className="py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody>
              {[essential, growth].map((plan) => (
                <tr key={plan.label} className="border-b border-line align-top">
                  <td className="py-4 pr-6 font-medium">{plan.label}</td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(plan.monthlySeatRate)}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(plan.annualSeatRate)}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {plan.includedAiResolutions.toLocaleString("en-US")}
                  </td>
                  <td className="py-4 text-xs leading-6 text-muted">
                    Tickets unlimited in the catalog record.
                  </td>
                </tr>
              ))}
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-6 font-medium">AI resolution pack</td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usdPrecise.format(packs.rate)} / {packs.size}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usdPrecise.format(packs.rate)} / {packs.size}
                </td>
                <td className="py-4 pr-6 text-right font-mono">—</td>
                <td className="py-4 text-xs leading-6 text-muted">
                  Bought in whole packs beyond the plan allowance; same rate
                  on both billing cycles in the model.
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
          How the two meters interact
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            The seat meter is the simple half: seats × the plan rate, with
            tickets unlimited, so volume handled by people never adds a line.
            The model prices both plans and selects the cheaper for the
            scenario — {card?.detail ?? ""} at the default settings.
          </p>
          <p>
            The pack meter is where the total is decided. Each plan includes
            an AI resolution allowance — {essential.includedAiResolutions} on
            Essential, {growth.includedAiResolutions} on Growth — and every
            resolution beyond it is covered by packs of {packs.size} at{" "}
            {usdPrecise.format(packs.rate)}. At the default scenario&apos;s{" "}
            {monthlyScenario.aiResolutions.toLocaleString("en-US")}{" "}
            resolutions, the packs cost more than the seats on either plan,
            which is why the plan with the larger allowance wins despite its
            higher seat rate. Drop the AI rate to {lowAiInputs.aiRate}% and
            the selection flips: {lowAiEssential.detail}, totaling{" "}
            {lowAiCard ? usd.format(lowAiCard.monthly) : "—"}.
          </p>
          <p>
            So the question Text pricing actually asks a team is not
            &quot;how many tickets?&quot; but &quot;how many AI resolutions
            per seat?&quot; A team that automates little pays mostly seat
            rates; a team that automates aggressively pays mostly pack
            rates, and should compare the pack rate against per-resolution
            pricing elsewhere before assuming the seat headline is the cost.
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
                  Text (monthly plan)
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Text (annual plan)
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
          Note that Text&apos;s total rises with ticket volume in these rows
          even though tickets are unlimited — what rises is the AI
          resolution count riding on that volume. Run your own figures
          through the{" "}
          <Link
            href="/gorgias-cost-calculator"
            className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            Gorgias cost calculator
          </Link>
          .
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
          Text next to the Gorgias baseline
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            In the default scenario the modeled baseline is{" "}
            {usd.format(gorgias.monthly)} per month — a tier rate plus{" "}
            {usd.format(gorgias.ticketOverage)} of ticket overage plus{" "}
            {usd.format(gorgias.aiCharges)} of per-resolution AI charges —
            against {card ? usd.format(card.monthly) : "—"} for Text. Both
            totals are AI-dominated at this scenario; the difference is how
            the AI is bought — per resolution on the baseline, in packs of{" "}
            {packs.size} here — and that the baseline also charges for the
            human-handled tickets above its allowance while Text does not
            meter tickets at all.
          </p>
          <p>
            The trade-off recorded in the catalog: {meta.tradeoffNote ?? ""}{" "}
            Our{" "}
            <Link
              href="/gorgias-alternatives"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias alternatives
            </Link>{" "}
            page models all five replacements on this scenario, and{" "}
            <Link
              href="/helpdesk-pricing"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              HelpDesk pricing
            </Link>{" "}
            shows the same unified record from the shared-inbox product&apos;s
            side.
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
            A poor fit, on the structure recorded here: teams that need
            Gorgias-depth Shopify sidebar order actions as part of the daily
            workflow, and teams whose AI resolution volume is high but
            spiky — pack purchases are whole-pack, so a single heavy month
            buys capacity in {packs.size}-resolution steps whether or not
            the following month uses it.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Text pricing FAQ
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
          ·{" "}
          <Link
            href="/smartsupp-pricing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Smartsupp
          </Link>{" "}
          · Text (this page) ·{" "}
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
