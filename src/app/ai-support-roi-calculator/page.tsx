import type { Metadata } from "next";
import Link from "next/link";
import AiRoiCalculator from "@/components/ai-roi-calculator";
import AffiliateNotice from "@/components/affiliate-notice";
import JsonLd from "@/components/json-ld";
import {
  AFFILIATE_FALLBACK_HREF,
  affiliateLinks,
  getAffiliateUrl,
  type AffiliateKey,
} from "@/config/affiliates";
import {
  getDefaultInputs,
  PRICING_LABEL,
  pricingCatalog,
} from "@/lib/pricing/engine";
import {
  computeRoi,
  ROI_DEFAULT_HUMAN_COST_PER_TICKET,
  ROI_DEFAULT_SETUP_COST,
  ROI_VENDOR_OPTIONS,
  type RoiVendorKey,
} from "@/lib/pricing/roi";

const catalog = pricingCatalog;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/ai-support-roi-calculator`;
const PAGE_SUB_ID = "ai-support-roi-calculator";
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
  title: "AI support ROI calculator",
  description:
    "Model what an AI support layer returns: enter ticket volume, your own human cost per ticket and an expected AI resolution rate to get the AI plan cost, net monthly and annual savings and the break-even resolution rate, priced from a public catalog.",
  alternates: {
    canonical: "/ai-support-roi-calculator",
  },
  openGraph: {
    type: "website",
    url: "/ai-support-roi-calculator",
    title: "AI support ROI calculator | SupportMargin",
    description:
      "AI plan cost, net savings and break-even resolution rate for e-commerce support teams, with every formula published and every price traced to a public pricing catalog.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI support ROI calculator | SupportMargin",
    description:
      "What does an AI support layer actually return? Model it with your own labor cost.",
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

export default function AiSupportRoiCalculatorPage() {
  const defaults = getDefaultInputs();
  const defaultRoiInputs = {
    tickets: defaults.tickets,
    aiRate: defaults.aiRate,
    humanCostPerTicket: ROI_DEFAULT_HUMAN_COST_PER_TICKET,
    setupCost: ROI_DEFAULT_SETUP_COST,
    billing: defaults.billing,
  };

  const snapshotRows = ROI_VENDOR_OPTIONS.map((option) => {
    const result = computeRoi({ ...defaultRoiInputs, vendor: option.key });
    return { option, result };
  });
  const zipchatSnapshot = snapshotRows.find(
    (row) => row.option.key === "zipchat",
  )?.result;

  const zipchat = catalog.products.zipchat;
  const smartsupp = catalog.products.smartsupp;
  const text = catalog.products.text;
  const assumptions = catalog.defaults.assumptions;

  const answerCapsule = `AI support pays back in this model only when the labor it takes over is worth more than the plan: net monthly saving = (tickets × AI resolution rate × your human cost per ticket) − the AI plan's catalog price. At the default scenario — ${defaults.tickets.toLocaleString("en-US")} tickets, ${defaults.aiRate}% AI resolution and a placeholder ${usd.format(ROI_DEFAULT_HUMAN_COST_PER_TICKET)} human cost per ticket — the standalone Zipchat AI plan models at ${usd.format(zipchatSnapshot?.aiPlanCost ?? 0)} per month against ${usd.format(zipchatSnapshot?.avoidedHumanCost ?? 0)} of labor taken over, a net ${usd.format(zipchatSnapshot?.netMonthlySaving ?? 0)} per month. Replace the placeholder labor cost with your own figure before reading anything into that gap. Figures are modeled estimates verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "What AI resolution rate should I enter?",
      answer:
        "Your own measured rate, not a benchmark. SupportMargin publishes no industry-average resolution rate, because vendor definitions of a 'resolution' differ and a borrowed average would misprice your store. If you have not piloted an AI tool yet, run the calculator at a cautious rate you can defend from your own queue — for example the share of tickets that are repetitive status and policy questions — and treat anything above it as unproven until a pilot measures it.",
    },
    {
      question: "How is the break-even resolution rate calculated?",
      answer:
        "Break-even rate = AI plan cost ÷ (monthly tickets × your human cost per ticket) × 100. It is the resolution rate at which the labor AI takes over exactly covers the plan cost. For per-resolution and per-pack pricing the plan cost scales with volume, so the break-even is computed against the plan cost at your entered rate; for Zipchat's step-priced tiers it is the rate needed to clear the tier your entered rate selects. Below break-even, the option costs more than the labor it replaces at your inputs.",
    },
    {
      question: "Why do the four AI options price so differently at the same volume?",
      answer: `Because they sell different units. Zipchat sells a standalone AI reply plan tiered by modeled replies (${zipchat.replyTiers[0].includedReplies.toLocaleString("en-US")} to ${zipchat.replyTiers[zipchat.replyTiers.length - 1].includedReplies.toLocaleString("en-US")} replies). The Gorgias AI Agent is a per-resolution meter (${usdPrecise.format(assumptions.aiFeeMonthly)} per resolution on monthly billing in our editable assumption) stacked on a helpdesk you still pay for. Smartsupp sells AI as packs of ${smartsupp.aiPacks.size} AI chats on top of a seat plan, and Text sells resolution packs of ${text.aiPacks.size} beyond a plan's included allowance. The calculator prices each unit honestly and states what each total leaves out.`,
    },
    {
      question: "Does this calculator include the helpdesk platform cost?",
      answer:
        "No — deliberately. It prices the AI layer and the labor it replaces, because mixing platform seats into an ROI figure hides which cost is doing the work. Two of the four options (Smartsupp packs, Text packs) also exclude the seat plan they attach to, and the Gorgias option is the AI meter only. For the full platform comparison — helpdesk tiers, overages, seats and AI together — use the Gorgias cost calculator, which models all six products on one scenario.",
    },
    {
      question: "Are the savings a guarantee?",
      answer:
        "No. Every output is a modeled estimate built from your inputs and public catalog pricing verified " +
        catalog.verifiedAt +
        ". Real returns depend on the resolution rate you actually achieve, the labor cost you actually avoid (agents are rarely reducible ticket-by-ticket), and the plan terms you sign. Treat a positive result as a reason to pilot and measure, not as a forecast.",
    },
  ];

  const softwareApplicationSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${pageUrl}#software`,
    name: "SupportMargin AI Support ROI Calculator",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: pageUrl,
    description:
      "Free online research calculator for modeling the return on an AI customer support layer: AI plan cost, net monthly and annual savings, break-even AI resolution rate and setup payback, priced from a public pricing catalog with published formulas. Outputs are illustrative modeled estimates, not vendor quotes or savings guarantees.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: catalog.currency,
    },
    publisher: {
      "@type": "Organization",
      name: "SupportMargin",
      url: siteUrl,
    },
  };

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
        name: "AI support ROI calculator",
        item: pageUrl,
      },
    ],
  };

  return (
    <article className="py-16 sm:py-20">
      <JsonLd data={softwareApplicationSchema} />
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />

      <header className="max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">
          Tools / AI ROI model
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          AI support ROI calculator
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          What does an AI support layer actually return? Enter your ticket
          volume, your own human cost per ticket and the AI resolution rate
          you expect, and the model prices four catalog AI options against
          the labor they would take over — formulas published, prices traced
          to the same public catalog as the rest of this site.
        </p>
      </header>

      <AffiliateNotice className="mt-8 max-w-3xl" />

      <p className="mt-3 max-w-3xl text-xs leading-6 text-muted">
        Verify live pricing on vendor site. All amounts shown are modeled
        estimates from editable assumptions, not verified quotes or savings
        guarantees.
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

      <div className="mt-14">
        <AiRoiCalculator />
      </div>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="ssr-snapshot"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2
            id="ssr-snapshot"
            className="font-serif text-2xl tracking-tight sm:text-3xl"
          >
            Default-scenario snapshot
          </h2>
          <p className="text-xs text-muted">No JavaScript required to read.</p>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. All four options at the default scenario:{" "}
          {defaults.tickets.toLocaleString("en-US")} tickets,{" "}
          {defaults.aiRate}% AI resolution, monthly billing, and the
          placeholder human cost of {usd.format(ROI_DEFAULT_HUMAN_COST_PER_TICKET)}{" "}
          per ticket, which values the labor AI takes over at{" "}
          {usd.format(snapshotRows[0].result.avoidedHumanCost)} per month.
          Plan costs are not like-for-like — the notes column states what
          each one leaves out.
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">AI option</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Plan cost / month
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Net saving / month
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Net saving / year
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Break-even rate
                </th>
                <th className="py-3 font-medium">Plan covers</th>
              </tr>
            </thead>
            <tbody>
              {snapshotRows.map(({ option, result }) => (
                <tr key={option.key} className="border-b border-line align-top">
                  <td className="py-4 pr-6 font-medium">{option.label}</td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(result.aiPlanCost)}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {result.netMonthlySaving < 0 ? "−" : ""}
                    {usd.format(Math.abs(result.netMonthlySaving))}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {result.netAnnualSaving < 0 ? "−" : ""}
                    {usd.format(Math.abs(result.netAnnualSaving))}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {result.breakEvenRatePercent === null
                      ? "—"
                      : `${result.breakEvenRatePercent}%`}
                  </td>
                  <td className="py-4 text-xs leading-6 text-muted">
                    {option.includes} Not included: {option.excludes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="method"
      >
        <h2
          id="method"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Method: the formulas, in full
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            The model is deliberately small enough to audit. With T = monthly
            tickets, R = expected AI resolution rate, H = your loaded human
            cost per ticket, and P = the selected option&apos;s plan cost at
            that volume:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>AI resolutions = T × R ÷ 100, rounded to a whole ticket.</li>
            <li>Labor AI takes over = AI resolutions × H.</li>
            <li>Remaining human cost = (T − AI resolutions) × H.</li>
            <li>Net monthly saving = labor AI takes over − P.</li>
            <li>Net annual saving = net monthly saving × {catalog.monthsPerYear}.</li>
            <li>
              Break-even resolution rate = P ÷ (T × H) × 100 — the rate at
              which the labor taken over exactly covers the plan cost.
            </li>
            <li>
              Payback period = one-time setup cost ÷ net monthly saving, in
              months; it does not exist when the net saving is zero or
              negative.
            </li>
          </ul>
          <p>
            P is never a typed-in constant: it is computed from the pricing
            catalog for the option you select. Zipchat&apos;s P is the reply
            tier that covers AI resolutions ×{" "}
            {catalog.defaults.assumptions.zipchatRepliesPerResolution} modeled
            replies per resolution (the catalog&apos;s editable assumption,
            shared with the cost calculator). The Gorgias AI meter&apos;s P
            is AI resolutions × the catalog&apos;s per-resolution fee
            assumption ({usdPrecise.format(assumptions.aiFeeMonthly)} monthly
            billing, {usdPrecise.format(assumptions.aiFeeAnnual)} annual).
            Smartsupp&apos;s P is whole Mira packs of {smartsupp.aiPacks.size}{" "}
            AI chats. Text&apos;s P is whole resolution packs of{" "}
            {text.aiPacks.size} beyond the {text.plans.essential.label}{" "}
            plan&apos;s {text.plans.essential.includedAiResolutions} included
            resolutions.
          </p>
          <p>
            Two inputs are yours, not the catalog&apos;s. H — the loaded human
            cost per ticket — starts at a placeholder{" "}
            {usd.format(ROI_DEFAULT_HUMAN_COST_PER_TICKET)} because
            SupportMargin publishes no labor benchmark and inventing one
            would poison every output; replace it with your own payroll-based
            figure. R is likewise your measured or piloted rate. The model
            also assumes avoided labor is worth its full cost per ticket,
            which overstates returns when agents cannot actually be reduced
            ticket-by-ticket — read positive results as an upper bound that
            justifies a pilot, not a budget line.
          </p>
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="unit-prices"
      >
        <h2
          id="unit-prices"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          The AI unit prices behind the model
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. These are the catalog records the calculator
          prices from (verified {catalog.verifiedAt}); the same records drive
          the{" "}
          <Link
            href="/gorgias-cost-calculator"
            className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            Gorgias cost calculator
          </Link>
          .
        </p>
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <div className="border border-line p-5">
            <h3 className="font-serif text-lg">{zipchat.name}</h3>
            <p className="mt-2 text-xs leading-6 text-muted">
              Standalone AI reply plan, tiered by included replies per month.
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              {zipchat.replyTiers.map((tier) => (
                <div key={tier.label} className="flex justify-between gap-4">
                  <dt className="text-muted">
                    {tier.label} · {tier.includedReplies.toLocaleString("en-US")}{" "}
                    replies
                  </dt>
                  <dd className="font-mono">
                    {usd.format(tier.monthlyRate)} / {usd.format(tier.annualRate)}{" "}
                    annual
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 border-t border-line pt-5">
              <VendorCta affiliateKey="zipchat" />
              <p className="mt-2 text-xs leading-5 text-muted">
                Zipchat is modeled from its public pricing; no partner link
                is active, so the plan is presented as data only. Full
                breakdown on the{" "}
                <Link
                  href="/zipchat-pricing"
                  className="underline decoration-line underline-offset-4 hover:text-accent"
                >
                  Zipchat pricing
                </Link>{" "}
                page.
              </p>
            </div>
          </div>

          <div className="border border-line p-5">
            <h3 className="font-serif text-lg">Gorgias AI Agent meter</h3>
            <p className="mt-2 text-xs leading-6 text-muted">
              A per-resolution meter stacked on the Gorgias helpdesk tiers.
              The fee is an editable assumption in the catalog, not a quoted
              rate.
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Per resolution, monthly billing</dt>
                <dd className="font-mono">
                  {usdPrecise.format(assumptions.aiFeeMonthly)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Per resolution, annual billing</dt>
                <dd className="font-mono">
                  {usdPrecise.format(assumptions.aiFeeAnnual)}
                </dd>
              </div>
            </dl>
            <div className="mt-5 border-t border-line pt-5">
              <Link
                href="/gorgias-pricing"
                className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
              >
                See the full Gorgias pricing breakdown →
              </Link>
              <p className="mt-2 text-xs leading-5 text-muted">
                Gorgias is the modeled baseline on this site and carries no
                partner link.
              </p>
            </div>
          </div>

          <div className="border border-line p-5">
            <h3 className="font-serif text-lg">{smartsupp.name} Mira AI</h3>
            <p className="mt-2 text-xs leading-6 text-muted">
              AI sold as an add-on pack on top of a Smartsupp seat plan.
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  {smartsupp.aiPacks.label} · {smartsupp.aiPacks.size} AI chats
                </dt>
                <dd className="font-mono">
                  {usd.format(smartsupp.aiPacks.monthlyRate)} /{" "}
                  {usd.format(smartsupp.aiPacks.annualRate)} annual
                </dd>
              </div>
            </dl>
            <div className="mt-5 border-t border-line pt-5">
              <VendorCta affiliateKey="smartsupp" />
            </div>
          </div>

          <div className="border border-line p-5">
            <h3 className="font-serif text-lg">{text.name} AI packs</h3>
            <p className="mt-2 text-xs leading-6 text-muted">
              AI resolutions bundled per plan, then sold as packs. HelpDesk
              shares this pricing record.
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  Included on {text.plans.essential.label}
                </dt>
                <dd className="font-mono">
                  {text.plans.essential.includedAiResolutions} resolutions
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  Included on {text.plans.growth.label}
                </dt>
                <dd className="font-mono">
                  {text.plans.growth.includedAiResolutions} resolutions
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  Pack of {text.aiPacks.size} resolutions
                </dt>
                <dd className="font-mono">{usdPrecise.format(text.aiPacks.rate)}</dd>
              </div>
            </dl>
            <div className="mt-5 border-t border-line pt-5">
              <VendorCta affiliateKey="text" />
            </div>
          </div>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          AI ROI FAQ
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
              The full platform model: helpdesk tiers, ticket overages, seats
              and AI charges for all six products on one scenario.
            </p>
          </div>
          <div className="border border-line p-5">
            <Link
              href="/zipchat-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Zipchat pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The standalone AI reply plan broken down by tier, with its own
              break-even modeling against the Gorgias AI meter.
            </p>
          </div>
          <div className="border border-line p-5">
            <Link
              href="/best-helpdesk-for-shopify"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Best helpdesk for Shopify →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              Choosing the platform underneath the AI layer, by store size,
              on the same catalog and scenarios.
            </p>
          </div>
        </div>
      </section>

      <p className="mt-14 border-t border-line pt-6 text-xs leading-6 text-muted">
        Method note: figures on this page are generated from the public
        pricing catalog (verified {catalog.verifiedAt}) by the published
        formulas above. They are modeled estimates for scenario comparison,
        not vendor quotes and not savings guarantees, and they inherit every
        assumption stated above. Last verified: {catalog.verifiedAt}{" "}
        (catalog verification month).
      </p>
    </article>
  );
}
