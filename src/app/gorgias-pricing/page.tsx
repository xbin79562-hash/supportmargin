import type { Metadata } from "next";
import Link from "next/link";
import AffiliateNotice from "@/components/affiliate-notice";
import PriceAlertForm from "@/components/price-alert-form";
import JsonLd from "@/components/json-ld";
import {
  computeScenario,
  computeVariableUsageShare,
  formatVariableUsageShare,
  getDefaultAssumptions,
  getDefaultInputs,
  GORGIAS_TIERS,
  PRICING_LABEL,
  pricingCatalog,
  type ScenarioInputs,
} from "@/lib/pricing/engine";

const catalog = pricingCatalog;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/gorgias-pricing`;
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
  title: "Gorgias pricing",
  description:
    "Gorgias pricing broken down by meter: the four helpdesk tiers, per-ticket overages and per-resolution AI charges, with modeled monthly totals for small e-commerce teams.",
  alternates: {
    canonical: "/gorgias-pricing",
  },
  openGraph: {
    type: "website",
    url: "/gorgias-pricing",
    title: "Gorgias pricing | SupportMargin",
    description:
      "The four Gorgias tiers, ticket overage rates and AI per-resolution charges, modeled for 1–5 person Shopify and DTC support teams.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Gorgias pricing | SupportMargin",
    description:
      "Gorgias tiers, overage rates and AI charges, broken down and modeled.",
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

export default function GorgiasPricingPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const monthlyScenario = computeScenario(inputs, assumptions, "monthly");
  const annualScenario = computeScenario(inputs, assumptions, "annual");
  const gorgias = monthlyScenario.gorgias;
  const variableShare = computeVariableUsageShare(gorgias);

  const teamRows = teamSizes.map((size) => {
    const scenarioInputs: ScenarioInputs = {
      ...inputs,
      tickets: size.tickets,
      seats: size.seats,
    };
    const monthly = computeScenario(scenarioInputs, assumptions, "monthly");
    const annual = computeScenario(scenarioInputs, assumptions, "annual");
    return { ...size, monthly, annual };
  });

  const starter = GORGIAS_TIERS.find((tier) => tier.id === "starter");
  const basic = GORGIAS_TIERS.find((tier) => tier.id === "basic");

  const answerCapsule = `There is no single Gorgias monthly price: the bill is a helpdesk tier rate plus a per-ticket overage meter plus a per-resolution AI meter. In our default model (${inputs.tickets.toLocaleString("en-US")} tickets, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats, monthly billing), the auto-selected ${gorgias.tier.label} tier produces ${usd.format(gorgias.monthly)} per month — ${usd.format(gorgias.rate)} of tier rate, ${usd.format(gorgias.ticketOverage)} of ticket overage and ${usd.format(gorgias.aiCharges)} of AI charges. Figures are illustrative modeled estimates verified ${catalog.verifiedAt}; verify live pricing on the vendor site.`;

  const faqItems = [
    {
      question: "How much does Gorgias cost a small team per month?",
      answer: `There is no flat figure, because two usage meters sit on top of the tier rate. In our model, a solo operator at 300 tickets and 1 seat totals ${usd.format(teamRows[0].monthly.gorgias.monthly)} per month on monthly billing, the default small-team scenario (1,000 tickets, ${inputs.aiRate}% AI, ${inputs.seats} seats) totals ${usd.format(gorgias.monthly)}, and a growing team at 3,000 tickets and 5 seats totals ${usd.format(teamRows[2].monthly.gorgias.monthly)}. These are modeled estimates from public pricing verified ${catalog.verifiedAt}, not quotes.`,
    },
    {
      question: "What does Gorgias charge for tickets above the plan allowance?",
      answer: `In the public pricing recorded in our catalog, the per-ticket overage is ${usdPrecise.format(GORGIAS_TIERS[0].overagePerTicket)} on the Starter and Basic tiers and ${usdPrecise.format(GORGIAS_TIERS[2].overagePerTicket)} on Pro and Advanced. Overage applies to every ticket above the tier's included allowance, so the charge grows linearly with volume until a higher tier becomes cheaper.`,
    },
    {
      question: "How much does the Gorgias AI Agent add to the bill?",
      answer: `The AI Agent is modeled as a separate per-resolution meter. Our editable assumption is ${usdPrecise.format(assumptions.aiFeeMonthly)} per resolution on monthly billing and ${usdPrecise.format(assumptions.aiFeeAnnual)} on annual billing. At the default scenario's ${monthlyScenario.aiResolutions.toLocaleString("en-US")} AI resolutions, that meter alone contributes ${usd.format(gorgias.aiCharges)} per month, on top of the helpdesk ticket meter. Change the fee in the calculator to match a live quote.`,
    },
    {
      question: "Is annual billing cheaper in the model?",
      answer: `At 1,000 tickets, the modeled effective monthly cost moves from ${usd.format(gorgias.monthly)} on monthly billing to ${usd.format(annualScenario.gorgias.monthly)} on annual billing. Two things change at once: the per-month tier rates are lower, and the auto-selected tier changes — the annual run selects ${annualScenario.gorgias.tier.label} instead of ${gorgias.tier.label}, because Starter is monthly-only and the annual overage math favors the larger included allowance. Check cancellation terms before committing to a year.`,
    },
    {
      question: "Are support seats charged separately?",
      answer:
        "Not in this catalog's model. The helpdesk tiers include seats, so no separate per-seat fee is added to the Gorgias-style baseline; the Starter tier is the exception to note, as it is monthly-only and capped at 3 seats. Seat-based tools elsewhere in our comparisons bill per seat instead, which is the structural difference the calculator is built to show.",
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
        name: "Gorgias pricing",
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
          Vendor pricing / Gorgias
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Gorgias pricing, broken down by meter
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          A Gorgias bill has three moving parts: a helpdesk tier rate, a
          per-ticket overage meter and a per-resolution AI meter. This page
          separates them, using the same public pricing catalog and model as
          our calculator, so each figure can be traced and re-checked.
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
        aria-labelledby="tiers"
      >
        <h2
          id="tiers"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          The four tiers in the catalog
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          Rates below are the per-month tier rates recorded
          in our pricing catalog (verified {catalog.verifiedAt}). Helpdesk
          tiers include seats; AI Agent resolutions are modeled as an
          additional per-resolution charge, covered in the AI meter section
          below.
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="data-table w-full min-w-[52rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Tier</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Monthly billing
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Annual billing (per month)
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Included tickets / month
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Overage per ticket
                </th>
                <th className="py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody>
              {GORGIAS_TIERS.map((tier) => (
                <tr key={tier.id} className="border-b border-line align-top">
                  <td className="py-4 pr-6 font-medium">{tier.label}</td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(tier.monthlyRate)}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {tier.monthlyOnly ? "—" : usd.format(tier.annualRate)}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {tier.includedTickets.toLocaleString("en-US")}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usdPrecise.format(tier.overagePerTicket)}
                  </td>
                  <td className="py-4 text-xs leading-6 text-muted">
                    {tier.monthlyOnly ? "Monthly billing only. " : ""}
                    {tier.maxSeats
                      ? `Capped at ${tier.maxSeats} seats.`
                      : "Seats included."}
                  </td>
                </tr>
              ))}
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
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="ticket-meter"
      >
        <h2
          id="ticket-meter"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Meter one: tickets and overage
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            Each tier includes a monthly ticket allowance —{" "}
            {starter?.includedTickets.toLocaleString("en-US")} on Starter,{" "}
            {basic?.includedTickets.toLocaleString("en-US")} on Basic, rising
            to{" "}
            {GORGIAS_TIERS[3].includedTickets.toLocaleString("en-US")} on
            Advanced. Every ticket above the allowance is billed at the
            tier&apos;s overage rate. Because the overage rate is flat, the
            ticket meter grows in a straight line with volume; nothing about
            it is capped.
          </p>
          <p>
            Our model auto-selects the cheapest eligible tier for the
            scenario, which is why the selected tier changes as volume grows:
            at some point, paying a higher tier rate for a larger allowance
            costs less than staying on a small tier and paying overage on
            every extra ticket. In the default scenario, the{" "}
            {gorgias.tier.label} tier leaves{" "}
            {gorgias.overageTickets.toLocaleString("en-US")} of{" "}
            {inputs.tickets.toLocaleString("en-US")} tickets above its{" "}
            {gorgias.includedTickets.toLocaleString("en-US")}-ticket
            allowance, producing {usd.format(gorgias.ticketOverage)} of
            overage.
          </p>
          <p>
            Seats do not add a separate line in this model: the tiers include
            seats, so the ticket meter — not headcount — is what moves the
            helpdesk part of the bill. The exception is Starter, which is
            monthly-only and capped at {starter?.maxSeats} seats.
          </p>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="ai-meter"
      >
        <h2
          id="ai-meter"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Meter two: AI resolutions
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            The AI Agent runs on a second, separate meter: a charge per AI
            resolution. Our model treats the fee as an editable assumption —{" "}
            {usdPrecise.format(assumptions.aiFeeMonthly)} per resolution on
            monthly billing and {usdPrecise.format(assumptions.aiFeeAnnual)}{" "}
            on annual billing — because the applicable fee depends on the
            plan and terms a team actually signs. Replace it with your quoted
            fee in the calculator before relying on any total.
          </p>
          <p>
            The stacking problem is that the two meters climb together. An
            AI-resolved conversation can still consume a helpdesk ticket
            while also triggering the resolution charge, so in a peak month
            the overage line and the AI line rise in the same bill. At the
            default scenario, {monthlyScenario.aiResolutions.toLocaleString("en-US")}{" "}
            AI resolutions contribute {usd.format(gorgias.aiCharges)} — more
            than the tier rate and the ticket overage combined. Our{" "}
            <Link
              href="/blog/001-gorgias-double-billing"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              double-billing breakdown
            </Link>{" "}
            walks through that stacking in detail.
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
          Each row holds the AI resolution rate at{" "}
          {inputs.aiRate}% and varies only ticket volume and seats. Tier
          labels are the model&apos;s auto-selected cheapest eligible tier
          for that scenario.
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="data-table w-full min-w-[52rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Team size</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Tickets / month
                </th>
                <th className="py-3 pr-6 text-right font-medium">Seats</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Monthly plan (effective / month)
                </th>
                <th className="py-3 pr-6 font-medium">Tier selected</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Annual plan (effective / month)
                </th>
                <th className="py-3 font-medium">Tier selected</th>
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
                    {usd.format(row.monthly.gorgias.monthly)}
                  </td>
                  <td className="py-4 pr-6">{row.monthly.gorgias.tier.label}</td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(row.annual.gorgias.monthly)}
                  </td>
                  <td className="py-4">{row.annual.gorgias.tier.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          In the default scenario,{" "}
          {variableShare !== null
            ? `${formatVariableUsageShare(variableShare)} of the bill`
            : "most of the bill"}{" "}
          is usage meters (ticket overage plus AI charges) rather than the
          fixed tier rate. That share — not the tier rate — is what makes the
          bill hard to forecast before a peak month. Run your own volume
          through the{" "}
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
        aria-labelledby="when-to-switch"
      >
        <h2
          id="when-to-switch"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          When switching deserves a look
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            The model cannot make the switching decision, but it does surface
            the signals worth checking against your own invoices:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Usage meters (overage plus AI charges) regularly exceed the
              fixed tier rate, so the bill swings with volume while headcount
              stays flat.
            </li>
            <li>
              Peak months push you across a tier boundary, and the higher
              tier&apos;s rate applies long after volume falls back.
            </li>
            <li>
              The AI resolution meter is large enough that its per-resolution
              fee — an assumption here, a contract term on your invoice —
              deserves direct negotiation or a cap.
            </li>
          </ul>
          <p>
            If those patterns match your bills, the next step is a structured
            comparison rather than a reaction to one invoice. Our{" "}
            <Link
              href="/gorgias-alternatives"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias alternatives
            </Link>{" "}
            page models five replacements on the same scenario and the same
            public pricing, with the trade-offs the totals cannot show.
          </p>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-label="Gorgias pricing change alerts"
      >
        <PriceAlertForm defaultVendor="gorgias" />
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Gorgias pricing FAQ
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
        Method note: figures on this page are generated from the public
        pricing catalog (verified {catalog.verifiedAt}) by the same model as
        the calculator. They are modeled estimates for scenario comparison,
        not vendor quotes, and they inherit every assumption stated above.
        Last verified: {catalog.verifiedAt} (catalog verification month).
      </p>
    </article>
  );
}
