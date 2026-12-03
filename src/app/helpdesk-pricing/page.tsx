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
const product = catalog.products.helpdesk;
const shared = catalog.products.text;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/helpdesk-pricing`;
const PAGE_SUB_ID = "helpdesk-pricing";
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
  title: "HelpDesk pricing",
  description:
    "HelpDesk pricing broken down: the shared Text unified per-seat record, included AI resolutions and pack rate, with modeled totals for small e-commerce teams.",
  alternates: {
    canonical: "/helpdesk-pricing",
  },
  openGraph: {
    type: "website",
    url: "/helpdesk-pricing",
    title: "HelpDesk pricing | SupportMargin",
    description:
      "HelpDesk's shared unified per-seat pricing modeled for 1–5 person Shopify and DTC support teams.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "HelpDesk pricing | SupportMargin",
    description:
      "HelpDesk's shared unified pricing, broken down and modeled.",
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
      href={getAffiliateUrl("helpdesk", PAGE_SUB_ID)}
      target="_blank"
      rel="sponsored nofollow noopener"
      className="inline-flex items-center gap-1.5 border border-accent px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-accent hover:bg-highlight"
    >
      Review on vendor site
      <span aria-hidden="true">↗</span>
    </a>
  );
}

export default function HelpDeskPricingPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const monthlyScenario = computeScenario(inputs, assumptions, "monthly");
  const annualScenario = computeScenario(inputs, assumptions, "annual");
  const card = monthlyScenario.comparisons.find((c) => c.key === "helpdesk");
  const annualCard = annualScenario.comparisons.find(
    (c) => c.key === "helpdesk",
  );
  const gorgias = monthlyScenario.gorgias;
  const meta = getProductDisplayMeta("helpdesk");
  const { essential, growth } = shared.plans;
  const packs = shared.aiPacks;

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
      vendorMonthly: monthly.comparisons.find((c) => c.key === "helpdesk")
        ?.monthly,
      vendorAnnual: annual.comparisons.find((c) => c.key === "helpdesk")
        ?.monthly,
      gorgiasMonthly: monthly.gorgias.monthly,
      gorgiasAnnual: annual.gorgias.monthly,
    };
  });

  const answerCapsule = `HelpDesk is priced on Text's unified per-seat record in our catalog: Essential at ${usd.format(essential.monthlySeatRate)} per seat on monthly billing (${usd.format(essential.annualSeatRate)} annual) with ${essential.includedAiResolutions} AI resolutions included, Growth at ${usd.format(growth.monthlySeatRate)} per seat (${usd.format(growth.annualSeatRate)} annual) with ${growth.includedAiResolutions} included, and extra AI resolutions in packs of ${packs.size} at ${usdPrecise.format(packs.rate)}. In our default model (${inputs.tickets.toLocaleString("en-US")} tickets, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats), HelpDesk totals ${card ? usd.format(card.monthly) : "—"} per month on monthly billing and ${annualCard ? usd.format(annualCard.monthly) : "—"} on annual billing — identical to Text at every scenario, because the price record is the same. Figures are illustrative modeled estimates verified ${catalog.verifiedAt}; verify live pricing on the vendor site.`;

  const faqItems = [
    {
      question: "How much does HelpDesk cost a small team per month?",
      answer: `In our default scenario (${inputs.tickets.toLocaleString("en-US")} tickets, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats), HelpDesk models at ${card ? usd.format(card.monthly) : "—"} per month on monthly billing and ${annualCard ? usd.format(annualCard.monthly) : "—"} on annual billing. As with Text, most of that total is AI resolution packs rather than seat rates at this AI volume. These are modeled estimates from public pricing verified ${catalog.verifiedAt}, not quotes.`,
    },
    {
      question: "Is HelpDesk priced differently from Text?",
      answer:
        "No, not in this catalog. HelpDesk shares Text's unified pricing, and its catalog record reuses the Text price record outright, so every modeled total on this page equals the corresponding Text total. Anyone quoting a price difference between the two is working from a different source than the public unified record we model.",
    },
    {
      question: "How are AI resolutions billed on HelpDesk?",
      answer: `The same way as on the shared record: each plan includes an allowance (${essential.includedAiResolutions} on Essential, ${growth.includedAiResolutions} on Growth), and resolutions beyond it are covered by packs of ${packs.size} at ${usdPrecise.format(packs.rate)} per pack. The model prices both plans and selects the cheaper for the scenario, which is why the plan named in a total can change as AI volume changes.`,
    },
    {
      question: "Does ticket volume raise the HelpDesk bill?",
      answer:
        "Not directly. The shared record has unlimited tickets, so the seat side never meters volume; volume matters only because more tickets at a given AI rate means more AI resolutions, and resolutions beyond the allowance buy packs. A busy month handled mostly by people costs the same as a quiet one at the same headcount.",
    },
    {
      question: "HelpDesk or Text — how should a team choose?",
      answer:
        "Not on price: there is no modeled difference. The catalog positions HelpDesk for lean teams that want a simple shared inbox at the unified pricing, while Text is the broader platform record the pricing is drawn from. Choose on product fit, and use the totals here for both — they are the same numbers.",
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
        name: "HelpDesk pricing",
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
          Vendor pricing / HelpDesk
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          HelpDesk pricing, on the shared unified record
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          HelpDesk does not carry a separate price list in our catalog: it
          shares Text&apos;s unified per-seat pricing, and its record reuses
          that pricing outright. This page shows the shared record from
          HelpDesk&apos;s side — what a lean team running a shared inbox
          actually pays under it — with the identity of the two price
          records stated rather than hidden.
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
          The shared price record
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. Rates below are the unified per-seat rates
          recorded in our pricing catalog (verified {catalog.verifiedAt}).{" "}
          {product.notes}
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
                    Shared unified record; tickets unlimited.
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
        aria-labelledby="billing"
      >
        <h2
          id="billing"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          How the billing works for a shared inbox
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            The mechanics are the shared record&apos;s mechanics: seats ×
            the plan rate, tickets unlimited, and AI resolutions beyond the
            plan allowance covered by packs of {packs.size} at{" "}
            {usdPrecise.format(packs.rate)}. The model selects the cheaper
            of the two plans for each scenario — {card?.detail ?? ""} — so a
            HelpDesk total is produced by exactly the calculation a Text
            total is, with the same inputs.
          </p>
          <p>
            For a lean team, the practical reading is that the inbox itself
            is the cheap part. At the default scenario, the seat side is a
            small fraction of the{" "}
            {card ? usd.format(card.monthly) : "—"} total; the rest is AI
            packs. A team that keeps automation modest stays near the seat
            rate, and a team that automates heavily should budget from the
            pack rate, not the plan headline.
          </p>
          <p>
            The full plan-by-plan treatment of this record — including where
            the Essential/Growth break-even sits as AI volume changes — is
            on our{" "}
            <Link
              href="/text-pricing"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Text pricing
            </Link>{" "}
            page. Nothing there differs in price from what is modeled here;
            the difference is which product the reader is evaluating.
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
                  HelpDesk (monthly plan)
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  HelpDesk (annual plan)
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
          These totals are the Text totals by construction — the shared
          record leaves nothing to distinguish. Run your own figures through
          the{" "}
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
          HelpDesk next to the Gorgias baseline
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            In the default scenario the modeled baseline is{" "}
            {usd.format(gorgias.monthly)} per month — a tier rate plus{" "}
            {usd.format(gorgias.ticketOverage)} of ticket overage plus{" "}
            {usd.format(gorgias.aiCharges)} of per-resolution AI charges —
            against {card ? usd.format(card.monthly) : "—"} for HelpDesk.
            The structural difference is the ticket meter: the baseline
            charges for human-handled volume above an allowance, while the
            shared record does not meter tickets at all, so HelpDesk&apos;s
            exposure is seats and AI packs only.
          </p>
          <p>
            The recorded trade-off: {meta.tradeoffNote ?? ""} Our{" "}
            <Link
              href="/gorgias-alternatives"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias alternatives
            </Link>{" "}
            page models all five replacements on this scenario, and the{" "}
            <Link
              href="/blog/001-gorgias-double-billing"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              double-billing breakdown
            </Link>{" "}
            shows how the baseline&apos;s two meters stack in a peak month.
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
            one-click Shopify refund and order-edit actions inside the inbox
            as a daily workflow, and teams expecting a distinct HelpDesk
            price negotiation — the record is the family&apos;s unified
            pricing, so there is no separate HelpDesk rate card in this
            catalog to negotiate against.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          HelpDesk pricing FAQ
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
          ·{" "}
          <Link
            href="/text-pricing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Text
          </Link>{" "}
          · HelpDesk (this page) ·{" "}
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
