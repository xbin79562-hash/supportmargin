import type { Metadata } from "next";
import Link from "next/link";
import AffiliateNotice from "@/components/affiliate-notice";
import VendorCta from "@/components/vendor-cta";
import JsonLd from "@/components/json-ld";
import {
  getAffiliateUrl,
  type AffiliateKey,
} from "@/config/affiliates";
import {
  computeScenario,
  getDefaultAssumptions,
  getDefaultInputs,
  getProductDisplayMeta,
  MONTHS_PER_YEAR,
  PRICING_LABEL,
  pricingCatalog,
  type ComparisonKey,
  type ScenarioInputs,
} from "@/lib/pricing/engine";

const catalog = pricingCatalog;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/gorgias-alternatives`;
const PAGE_SUB_ID = "gorgias-alternatives";
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});

export const metadata: Metadata = {
  title: "Gorgias alternatives",
  description:
    "Five Gorgias alternatives modeled on one scenario for small Shopify and DTC teams: Smartsupp, Text, HelpDesk, LiveChat and Zipchat AI, with trade-offs and a migration checklist.",
  alternates: {
    canonical: "/gorgias-alternatives",
  },
  openGraph: {
    type: "website",
    url: "/gorgias-alternatives",
    title: "Gorgias alternatives | SupportMargin",
    description:
      "Five replacements for Gorgias modeled on the same tickets, AI rate and seats, using public pricing verified 2026-11.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Gorgias alternatives | SupportMargin",
    description:
      "Five Gorgias alternatives, modeled side by side on one scenario.",
  },
};

const teamSizes: Array<{ label: string; tickets: number; seats: number }> = [
  { label: "Solo operator", tickets: 300, seats: 1 },
  { label: "Small team (model default)", tickets: 1000, seats: 2 },
  { label: "Growing team", tickets: 3000, seats: 5 },
];

function deltaLabel(delta: number) {
  if (delta === 0) return "Same";
  return `${delta > 0 ? "+" : "−"}${usd.format(Math.abs(delta))}`;
}

export default function GorgiasAlternativesPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const scenario = computeScenario(inputs, assumptions, "monthly");
  const gorgiasMonthly = scenario.gorgias.monthly;
  const comparisons = scenario.comparisons;
  const alternativeValues = comparisons.map((card) => card.monthly);
  const alternativeMin = Math.min(...alternativeValues);
  const alternativeMax = Math.max(...alternativeValues);
  const cheapest = comparisons.find((card) => card.monthly === alternativeMin);
  const zipchatCard = comparisons.find((card) => card.key === "zipchat");
  const livechatCard = comparisons.find((card) => card.key === "livechat");

  const sizeRows = teamSizes.map((size) => {
    const scenarioInputs: ScenarioInputs = {
      ...inputs,
      tickets: size.tickets,
      seats: size.seats,
    };
    const sized = computeScenario(scenarioInputs, assumptions, "monthly");
    const lowest = sized.comparisons.reduce((a, b) =>
      b.monthly < a.monthly ? b : a,
    );
    return { ...size, scenario: sized, lowest };
  });

  const answerCapsule = `On one shared scenario — ${inputs.tickets.toLocaleString("en-US")} tickets a month, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats, monthly billing — our modeled Gorgias-style baseline is ${usd.format(gorgiasMonthly)} per month, and the five modeled alternatives run from ${usd.format(alternativeMin)} to ${usd.format(alternativeMax)}. The gap is a modeled difference in billing structure, not a savings promise: each alternative meters cost differently, and the sections below state what each total leaves out. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "What is the lowest-cost Gorgias alternative in the model?",
      answer: `At the default scenario, ${cheapest?.label ?? "the lowest modeled option"} models lowest at ${usd.format(alternativeMin)} per month on monthly billing, against a ${usd.format(gorgiasMonthly)} Gorgias-style baseline. Read the card before treating that as a recommendation: the model prices each vendor's published structure, and the lowest total can rest on different inclusions — Smartsupp's figure, for example, includes modeled Mira AI packs of 100 AI chats, while LiveChat's prices the Essential per-seat rate of its unified lineup, AI agents included.`,
    },
    {
      question: "Which alternative is easiest to budget when volume spikes?",
      answer:
        "The seat-based and tiered-reply structures, by construction. Smartsupp, Text, HelpDesk and LiveChat bill per seat, and Zipchat AI bills per reply tier, so their modeled totals move with headcount or a chosen tier rather than with every ticket. The Gorgias-style baseline is the only option here whose bill rises automatically with ticket overage and per-resolution AI charges in the same month. Predictability is a property of the billing model, not of any single month's total.",
    },
    {
      question: "Does Zipchat AI replace a helpdesk like Gorgias?",
      answer:
        "No. In our catalog it is an AI reply layer for deflecting repetitive pre-sale questions before they reach agents; it replaces neither human agents nor Gorgias's Shopify order integration, and it is not a full helpdesk. It also has no active partner link on this site, so it is presented as modeled data only — the figures remain published, and there is nothing to click through to.",
    },
    {
      question: "Why does LiveChat model so low next to the others?",
      answer:
        "Because the model prices LiveChat's Essential plan, the entry tier of its unified Text-family lineup, at $25 per seat on monthly billing — the cheaper of its two published per-seat rates. AI agents are included in that plan; the step-up Growth tier at $99 per seat would model higher, and Enterprise is custom-priced. Compare the inclusions, not just the totals.",
    },
    {
      question: "How do I choose between Text and HelpDesk?",
      answer:
        "On price, there is nothing to choose in this catalog: HelpDesk shares Text's unified per-seat pricing, so the two model identical totals at every scenario on this page. The choice is about product fit — HelpDesk is positioned for lean teams that want a simple shared inbox at that unified pricing, while Text is the broader messaging platform record the pricing is drawn from. Both are modeled with AI resolution packs on top of the per-seat rate.",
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
        name: "Gorgias alternatives",
        item: pageUrl,
      },
    ],
  };

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${pageUrl}#alternatives`,
    name: "Gorgias alternatives modeled by SupportMargin",
    itemListElement: comparisons.map((card, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: card.label,
      item: catalog.products[card.key].pricingUrl,
    })),
  };

  return (
    <article className="py-16 sm:py-20">
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={itemListSchema} />

      <header className="max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">
          Alternatives / Gorgias
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Gorgias alternatives, modeled on one scenario
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          For teams that have already decided to leave Gorgias and are
          choosing what replaces it. Five alternatives are modeled on the
          same tickets, AI rate and seats as our Gorgias baseline, from the
          same public pricing catalog — with the trade-offs each total hides
          stated next to it.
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

        <div className="card mt-8 border-accent/50 bg-accent-soft/40 p-6">
          <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-accent">
            Our pick, by situation
          </h3>
          <ul className="mt-4 space-y-4 text-sm leading-7">
            <li>
              <span className="font-medium">
                Mostly repetitive pre-sale questions?
              </span>{" "}
              An AI reply layer — Zipchat AI models at{" "}
              {usd.format(zipchatCard?.monthly ?? 0)}/mo on this scenario —
              deflects them before they reach agents. It does not replace
              your helpdesk, and it has no partner link here, so start with
              the{" "}
              <Link
                href="/zipchat-pricing"
                className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
              >
                Zipchat pricing breakdown
              </Link>
              .
            </li>
            <li>
              <span className="font-medium">
                Need a full inbox under $100/mo?
              </span>{" "}
              LiveChat Essential models at{" "}
              {usd.format(livechatCard?.monthly ?? 0)}/mo here, with AI agents
              included in the per-seat rate.{" "}
              {livechatCard ? (
                <span className="mt-3 block">
                  <VendorCta
                    affiliateKey="livechat"
                    subId={PAGE_SUB_ID}
                    modeledMonthly={livechatCard.monthly}
                  />
                </span>
              ) : null}
            </li>
            <li>
              <span className="font-medium">
                Live in the Shopify sidebar all day?
              </span>{" "}
              The Gorgias premium may be worth paying: its sidebar order
              actions are the deepest in this catalog, and the modeled gap
              has to cover rebuilding that workflow elsewhere. See the{" "}
              <Link
                href="/gorgias-pricing"
                className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
              >
                Gorgias pricing breakdown
              </Link>{" "}
              before you decide.
            </li>
          </ul>
          <p className="mt-5 border-t border-line pt-4 text-xs leading-5 text-muted">
            Picks follow the catalog positions and modeled totals on this
            page; commissions do not change them. Figures verified{" "}
            {catalog.verifiedAt} — verify live pricing on vendor sites.
          </p>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="why-leave"
      >
        <h2
          id="why-leave"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Why teams leave: three cost mechanics
        </h2>
        <div className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-3">
          <div className="border-t border-line pt-5">
            <h3 className="font-serif text-lg">The ticket overage meter</h3>
            <p className="mt-2 text-sm leading-6 text-muted">
              Every ticket above the tier allowance is billed per ticket, so
              the helpdesk line grows in a straight line with volume. A peak
              month is charged at full overage even if the following month is
              quiet.
            </p>
          </div>
          <div className="border-t border-line pt-5">
            <h3 className="font-serif text-lg">The AI resolution meter</h3>
            <p className="mt-2 text-sm leading-6 text-muted">
              AI resolutions are charged per resolution on a second meter, on
              top of the ticket meter. In the default scenario that meter is{" "}
              {usd.format(scenario.gorgias.aiCharges)} of the{" "}
              {usd.format(gorgiasMonthly)} baseline — the largest single
              component of the bill.
            </p>
          </div>
          <div className="border-t border-line pt-5">
            <h3 className="font-serif text-lg">Tier reselection</h3>
            <p className="mt-2 text-sm leading-6 text-muted">
              The cheapest eligible tier changes with volume and billing
              cycle: the default scenario selects{" "}
              {scenario.gorgias.tier.label} on monthly billing, and a
              different tier can apply on annual billing or at higher volume.
              The rate a team budgets on is therefore not stable across the
              year.
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-sm leading-7 text-muted">
          The full meter-by-meter breakdown is on our{" "}
          <Link
            href="/gorgias-pricing"
            className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            Gorgias pricing
          </Link>{" "}
          page, and the stacking effect is audited in the{" "}
          <Link
            href="/blog/001-gorgias-double-billing"
            className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            double-billing breakdown
          </Link>
          .
        </p>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="the-five"
      >
        <h2
          id="the-five"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          The five alternatives, card by card
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          Scenario: {inputs.tickets.toLocaleString("en-US")}{" "}
          tickets, {inputs.aiRate}% AI resolution, {inputs.seats} seats.
          Deltas compare each card with the {usd.format(gorgiasMonthly)}{" "}
          Gorgias-style baseline on monthly billing; a negative delta is a
          modeled difference, not a savings promise.
        </p>
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {comparisons.map((card) => {
            const meta = getProductDisplayMeta(card.key);
            const affiliateKey = catalog.products[card.key]
              .affiliateKey as AffiliateKey | null;
            return (
              <article
                key={card.key}
                className="card flex flex-col p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                  <h3 className="font-serif text-lg">{card.label}</h3>
                  <span className="text-xs uppercase tracking-[0.12em] text-muted">
                    {card.category}
                  </span>
                </div>
                <dl className="mt-5 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">
                      Effective monthly (monthly plan)
                    </dt>
                    <dd className="font-mono">{usd.format(card.monthly)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">
                      Effective monthly (annual plan)
                    </dt>
                    <dd className="font-mono">{usd.format(card.annual)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">
                      Annualized 12-month (monthly plan)
                    </dt>
                    <dd className="font-mono">
                      {usd.format(card.monthly * MONTHS_PER_YEAR)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Delta vs Gorgias (monthly plan)</dt>
                    <dd className="font-mono">
                      {deltaLabel(card.monthly - gorgiasMonthly)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 text-xs leading-6 text-muted">
                  {card.detail}
                </p>
                {meta.bestFor ? (
                  <p className="mt-3 text-sm leading-7 text-muted">
                    <span className="font-medium text-ink">Best for:</span>{" "}
                    {meta.bestFor}
                  </p>
                ) : null}
                {meta.tradeoffNote ? (
                  <p className="mt-2 text-sm leading-7 text-muted">
                    <span className="font-medium text-ink">Trade-off:</span>{" "}
                    {meta.tradeoffNote}
                  </p>
                ) : null}
                <div className="mt-auto border-t border-line pt-5">
                  {affiliateKey ? (
                    <VendorCta
                    affiliateKey={affiliateKey}
                    subId={PAGE_SUB_ID}
                    modeledMonthly={card.monthly}
                  />
                  ) : null}
                  {card.key === "zipchat" ? (
                    <p className="mt-3 text-xs leading-5 text-muted">
                      Modeled in the calculator; no partner link is active
                      yet, so this card is data only.
                    </p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-6 max-w-3xl text-xs leading-6 text-muted">
          <a
            href={getAffiliateUrl("chatbot", PAGE_SUB_ID)}
            target="_blank"
            rel="sponsored nofollow noopener"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            ChatBot
          </a>
          , from the same Text family, is listed in our{" "}
          <Link
            href="/#directory"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            tool directory
          </Link>{" "}
          but is not one of the five modeled alternatives — the calculator
          does not model it, so it has no card here. The modeled five above
          are the comparison this page stands behind.
        </p>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="side-by-side"
      >
        <h2
          id="side-by-side"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Same-scenario totals
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          One scenario, every option:{" "}
          {inputs.tickets.toLocaleString("en-US")} tickets, {inputs.aiRate}%
          AI resolution, {inputs.seats} seats.
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="data-table w-full min-w-[52rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Option</th>
                <th className="py-3 pr-6 font-medium">Billing model</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Monthly plan
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Annual plan
                </th>
                <th className="py-3 text-right font-medium">
                  Delta vs Gorgias (monthly)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-6 font-medium">
                  {catalog.products.gorgias.name} (baseline)
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {catalog.products.gorgias.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(gorgiasMonthly)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(
                    computeScenario(inputs, assumptions, "annual").gorgias
                      .monthly,
                  )}
                </td>
                <td className="py-4 text-right font-mono">baseline</td>
              </tr>
              {comparisons.map((card) => (
                <tr key={card.key} className="border-b border-line align-top">
                  <td className="py-4 pr-6 font-medium">
                    {card.label}
                    {card.key === "zipchat"
                      ? " — no active partner link"
                      : ""}
                  </td>
                  <td className="py-4 pr-6 font-mono text-xs text-muted">
                    {catalog.products[card.key].billingModel}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(card.monthly)}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(card.annual)}
                  </td>
                  <td className="py-4 text-right font-mono">
                    {deltaLabel(card.monthly - gorgiasMonthly)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
          Monthly-plan effective totals; the AI resolution
          rate stays at {inputs.aiRate}% while volume and seats change.
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="data-table w-full min-w-[52rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Option</th>
                {sizeRows.map((row) => (
                  <th
                    key={row.label}
                    className="py-3 pr-6 text-right font-medium"
                  >
                    {row.tickets.toLocaleString("en-US")} tickets ·{" "}
                    {row.seats} seat{row.seats > 1 ? "s" : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-6 font-medium">Gorgias-style baseline</td>
                {sizeRows.map((row) => (
                  <td
                    key={row.label}
                    className="py-4 pr-6 text-right font-mono"
                  >
                    {usd.format(row.scenario.gorgias.monthly)}
                  </td>
                ))}
              </tr>
              {comparisons.map((card) => (
                <tr key={card.key} className="border-b border-line align-top">
                  <td className="py-4 pr-6 font-medium">{card.label}</td>
                  {sizeRows.map((row) => {
                    const sized = row.scenario.comparisons.find(
                      (entry) => entry.key === card.key,
                    );
                    return (
                      <td
                        key={row.label}
                        className="py-4 pr-6 text-right font-mono"
                      >
                        {sized ? usd.format(sized.monthly) : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            At every size modeled here, the lowest total belongs to{" "}
            {sizeRows[0].lowest.label} at the solo scale and{" "}
            {sizeRows[2].lowest.label} at the growing scale — in both cases a
            fixed seat-plan structure rather than a usage meter. That is a
            statement about billing structure, not a universal ranking: the
            same fixed structures are also the ones whose catalog records
            note shallower Shopify sidebar order actions than Gorgias.
          </p>
          <p>
            Route by situation, not by the lowest number. A store whose
            problem is repetitive pre-sale questions is pricing an AI reply
            layer (Zipchat AI&apos;s stated role), not a helpdesk migration.
            A team whose headcount is stable but whose volume swings is
            pricing predictability, which is what the seat-based records
            offer. A team that uses Gorgias&apos;s sidebar order actions
            daily is pricing a workflow change, and the modeled gap has to
            cover the cost of rebuilding it — no table here can price that
            for you.
          </p>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="migration"
      >
        <h2
          id="migration"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Migration checklist
        </h2>
        <ol className="mt-6 max-w-3xl list-decimal space-y-3 pl-5 text-sm leading-7 text-muted">
          <li>
            Split your last three to six Gorgias invoices into the three
            meters — tier rate, ticket overage, AI charges — so you know
            which meter is actually driving your spend before you shop.
          </li>
          <li>
            Record your real ticket volume, AI resolution rate and seat
            count for one peak month and one quiet month, and run both
            through the{" "}
            <Link
              href="/gorgias-cost-calculator"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              calculator
            </Link>
            . A single average month hides the stacking this page is about.
          </li>
          <li>
            Before any trial ends, export your ticket history, macros and
            customer records from the current helpdesk, and confirm the
            export opens correctly. Data you cannot extract is data the
            migration cannot move.
          </li>
          <li>
            Run the replacement in parallel during a quiet period and keep
            the existing plan active until the new inbox is handling live
            volume. Do not let the old plan lapse mid-migration.
          </li>
          <li>
            Check how the replacement defines a ticket and an AI resolution
            against your current invoice definitions. Definitions differ
            between vendors, and a different definition changes the real
            total behind any modeled figure.
          </li>
          <li>
            Confirm the renewal and cancellation terms of the plan you are
            leaving in writing, and time the switch to them — on annual
            billing, the modeled savings of leaving early can be consumed by
            the term you have already paid for.
          </li>
        </ol>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Gorgias alternatives FAQ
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
          <div className="card p-5">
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
          <div className="card p-5">
            <Link
              href="/gorgias-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The four tiers, overage rates and AI charges behind the baseline
              used on this page.
            </p>
          </div>
          <div className="card p-5">
            <Link
              href="/blog/001-gorgias-double-billing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              The Gorgias double-billing trap →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              Why ticket overages and AI per-resolution charges spike in the
              same peak-season bill.
            </p>
          </div>
        </div>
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
