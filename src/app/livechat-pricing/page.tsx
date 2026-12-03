import type { Metadata } from "next";
import Link from "next/link";
import AffiliateNotice from "@/components/affiliate-notice";
import JsonLd from "@/components/json-ld";
import { getAffiliateUrl } from "@/config/affiliates";
import {
  computeScenario,
  getDefaultAssumptions,
  getDefaultInputs,
  getProductDisplayMeta,
  PRICING_LABEL,
  pricingCatalog,
  type ScenarioInputs,
} from "@/lib/pricing/engine";

const catalog = pricingCatalog;
const product = catalog.products.livechat;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/livechat-pricing`;
const PAGE_SUB_ID = "livechat-pricing";
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});
export const metadata: Metadata = {
  title: "LiveChat pricing",
  description:
    "LiveChat pricing broken down: the unified per-seat plans, what a seat total looks like at small-team sizes, and how per-seat billing compares with Gorgias's per-ticket meters.",
  alternates: {
    canonical: "/livechat-pricing",
  },
  openGraph: {
    type: "website",
    url: "/livechat-pricing",
    title: "LiveChat pricing | SupportMargin",
    description:
      "LiveChat's unified per-seat plans modeled for 1–5 person Shopify and DTC support teams, with AI agents included.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "LiveChat pricing | SupportMargin",
    description:
      "LiveChat per-seat plans, modeled totals and the Gorgias comparison.",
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
      href={getAffiliateUrl("livechat", PAGE_SUB_ID)}
      target="_blank"
      rel="sponsored nofollow noopener"
      className="inline-flex items-center gap-1.5 border border-accent px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-accent hover:bg-highlight"
    >
      Review on vendor site
      <span aria-hidden="true">↗</span>
    </a>
  );
}

export default function LiveChatPricingPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const monthlyScenario = computeScenario(inputs, assumptions, "monthly");
  const annualScenario = computeScenario(inputs, assumptions, "annual");
  const card = monthlyScenario.comparisons.find((c) => c.key === "livechat");
  const annualCard = annualScenario.comparisons.find(
    (c) => c.key === "livechat",
  );
  const gorgias = monthlyScenario.gorgias;
  const meta = getProductDisplayMeta("livechat");
  const essential = product.plans.essential;
  const growth = product.plans.growth;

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
      vendorMonthly: monthly.comparisons.find((c) => c.key === "livechat")
        ?.monthly,
      vendorAnnual: annual.comparisons.find((c) => c.key === "livechat")
        ?.monthly,
      gorgiasMonthly: monthly.gorgias.monthly,
      gorgiasAnnual: annual.gorgias.monthly,
    };
  });

  const answerCapsule = `LiveChat bills per seat, not per ticket: in the unified pricing recorded in our catalog, the Essential plan is ${usd.format(essential.monthlySeatRate)} per seat on monthly billing (${usd.format(essential.annualSeatRate)} on annual billing) and Growth is ${usd.format(growth.monthlySeatRate)} per seat (${usd.format(growth.annualSeatRate)} annual), with AI agents included in the plans. In our default model (${inputs.tickets.toLocaleString("en-US")} tickets, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats), LiveChat totals ${card ? usd.format(card.monthly) : "—"} per month on monthly billing and ${annualCard ? usd.format(annualCard.monthly) : "—"} on annual billing — the seat count sets the bill, and ticket volume does not move it. Figures are illustrative modeled estimates verified ${catalog.verifiedAt}; verify live pricing on the vendor site.`;

  const faqItems = [
    {
      question: "How much does LiveChat cost a two-seat team per month?",
      answer: `In our model, ${inputs.seats} seats on the plan the model selects total ${card ? usd.format(card.monthly) : "—"} per month on monthly billing and ${annualCard ? usd.format(annualCard.monthly) : "—"} per month on annual billing. The total is seats multiplied by the per-seat rate (${card?.detail ?? ""}), so it can be re-derived for any headcount without a calculator. These are modeled estimates from public pricing verified ${catalog.verifiedAt}, not quotes.`,
    },
    {
      question: "Does ticket volume change the LiveChat bill?",
      answer:
        "Not in this catalog's model. LiveChat's record is per-seat pricing, so a month with twice the tickets costs the same as a quiet month at the same headcount. That is the structural opposite of the Gorgias-style baseline, where every ticket above the tier allowance is billed per ticket and the total climbs with volume.",
    },
    {
      question: "Are LiveChat's AI agents charged per resolution?",
      answer:
        "Not in the pricing recorded here. The catalog notes that AI agents are included in the plans, and the model adds no per-resolution AI meter on top of the per-seat rate. That differs from the Gorgias-style baseline, where AI resolutions are modeled as a separate per-resolution charge — the meter that dominates the default Gorgias scenario.",
    },
    {
      question: "Essential or Growth — which plan does the model pick?",
      answer: `The model prices both published per-seat rates and selects the cheaper, which at the rates in this catalog is Essential (${usd.format(essential.monthlySeatRate)} per seat monthly, ${usd.format(essential.annualSeatRate)} annual) rather than Growth (${usd.format(growth.monthlySeatRate)} monthly, ${usd.format(growth.annualSeatRate)} annual). In this pricing record the two plans differ by rate; a team choosing Growth is deciding on grounds outside the price record, and the modeled totals here should not be read as a claim that the plans are otherwise identical.`,
    },
    {
      question: "What about the Enterprise plan?",
      answer:
        "Enterprise is custom-priced in the vendor's published lineup, so this catalog records it without a rate and the model does not price it. Any Enterprise figure would be a quote, not public pricing; teams evaluating it should compare the quoted per-seat rate against the Essential and Growth rates modeled here.",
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
        name: "LiveChat pricing",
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
          Vendor pricing / LiveChat
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          LiveChat pricing, per seat and nothing else
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          LiveChat now publishes the Text family&apos;s unified per-seat
          pricing. There is one meter — headcount — and AI agents are
          included in the plans rather than billed per resolution. This page
          lays out the recorded plans and models what the seat total looks
          like at small-team sizes, using the same catalog and model as our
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
          The plans in the catalog
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. Rates below are the per-seat rates recorded in
          our pricing catalog (verified {catalog.verifiedAt}). {product.notes}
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
                <th className="py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-6 font-medium">{essential.label}</td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(essential.monthlySeatRate)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(essential.annualSeatRate)}
                </td>
                <td className="py-4 text-xs leading-6 text-muted">
                  Entry plan of the unified lineup. AI agents included. The
                  model selects this plan at the catalog&apos;s rates.
                </td>
              </tr>
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-6 font-medium">{growth.label}</td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(growth.monthlySeatRate)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(growth.annualSeatRate)}
                </td>
                <td className="py-4 text-xs leading-6 text-muted">
                  Step-up plan of the unified lineup. AI agents included.
                </td>
              </tr>
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-6 font-medium">
                  {product.plans.enterprise.label}
                </td>
                <td className="py-4 pr-6 text-right font-mono">—</td>
                <td className="py-4 pr-6 text-right font-mono">—</td>
                <td className="py-4 text-xs leading-6 text-muted">
                  Custom-priced. Recorded without a rate and not modeled.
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
        aria-labelledby="seat-meter"
      >
        <h2
          id="seat-meter"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          How the per-seat meter works
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            The arithmetic is a single multiplication: seats × the plan&apos;s
            per-seat rate. Our model prices both published rates and selects
            the cheaper — {card?.detail ?? ""} — so at the rates recorded in
            this catalog, the Essential rate is what the modeled totals use.
            There is no ticket allowance to exceed and no overage rate in the
            record.
          </p>
          <p>
            Two consequences follow from the structure. First, the bill is
            known before the month starts: it changes only when headcount or
            plan changes, never because a sale weekend doubled ticket volume.
            Second, the cost of an idle seat is the full seat rate — a team
            that staffs up for a peak and keeps the seats pays for them in
            quiet months too. Neither is an argument by itself; they are the
            terms on which the comparison with a per-ticket meter has to be
            made.
          </p>
          <p>
            AI does not add a second meter here. Where the Gorgias-style
            baseline charges per AI resolution on top of its ticket meter,
            this record includes AI agents in the plan, so raising the AI
            resolution rate in a scenario does not change the LiveChat total
            at all.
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
                  LiveChat (monthly plan)
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  LiveChat (annual plan)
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
          Read the columns as structures, not as a verdict: LiveChat&apos;s
          total is flat across the ticket column because seats are held in
          proportion to team size here, while the baseline climbs with
          volume. Run your own headcount and volume through the{" "}
          <Link
            href="/gorgias-cost-calculator"
            className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            Gorgias cost calculator
          </Link>{" "}
          to see where the two structures cross for your store.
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
          LiveChat next to the Gorgias baseline
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            In the default scenario the modeled baseline is{" "}
            {usd.format(gorgias.monthly)} per month — a tier rate plus{" "}
            {usd.format(gorgias.ticketOverage)} of ticket overage plus{" "}
            {usd.format(gorgias.aiCharges)} of per-resolution AI charges —
            against {card ? usd.format(card.monthly) : "—"} for LiveChat.
            The gap is mostly the baseline&apos;s two usage meters, not the
            seat rate: remove volume growth and the meters shrink, while the
            seat total stays where headcount puts it.
          </p>
          <p>
            What the totals cannot show is in the catalog record:{" "}
            {meta.tradeoffNote ?? ""} Teams weighing a switch should price
            that workflow difference alongside the modeled gap; our{" "}
            <Link
              href="/gorgias-alternatives"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias alternatives
            </Link>{" "}
            page models all five replacements on this same scenario, and the{" "}
            <Link
              href="/blog/001-gorgias-double-billing"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              double-billing breakdown
            </Link>{" "}
            shows how the baseline&apos;s meters stack in a peak month.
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
            A poor fit, on the structure recorded here: teams whose support
            work runs on deep in-sidebar Shopify order actions, since the
            catalog record rates that depth below Gorgias; and teams with
            many occasional helpers rather than a stable seat count, because
            a per-seat meter charges for headcount whether or not those
            seats handle tickets in a given month.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          LiveChat pricing FAQ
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
          · LiveChat (this page) ·{" "}
          <Link
            href="/smartsupp-pricing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Smartsupp
          </Link>{" "}
          ·{" "}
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
