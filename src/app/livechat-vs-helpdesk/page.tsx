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
const pageUrl = `${siteUrl}/livechat-vs-helpdesk`;
const PAGE_SUB_ID = "livechat-vs-helpdesk";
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
  title: "LiveChat vs HelpDesk",
  description:
    "LiveChat vs HelpDesk modeled on one scenario: same Text-family seat rates, opposite AI pricing — AI agents included vs AI resolution packs.",
  alternates: {
    canonical: "/livechat-vs-helpdesk",
  },
  openGraph: {
    type: "website",
    url: "/livechat-vs-helpdesk",
    title: "LiveChat vs HelpDesk | SupportMargin",
    description:
      "Identical headline seat rates, very different modeled totals — the difference is how each record charges for AI. Verified 2026-11.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "LiveChat vs HelpDesk | SupportMargin",
    description:
      "Same family, same seat rates, different AI meter, modeled.",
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
  return scenario.comparisons.find((card) => card.key === key)?.detail ?? "";
}

export default function LiveChatVsHelpDeskPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const growthInputs = { ...inputs, tickets: 3000, seats: 5 };
  const midAiInputs = { ...inputs, aiRate: 20 };

  const defaultMonthly = computeScenario(inputs, assumptions, "monthly");
  const defaultAnnual = computeScenario(inputs, assumptions, "annual");
  const growthMonthly = computeScenario(growthInputs, assumptions, "monthly");
  const growthAnnual = computeScenario(growthInputs, assumptions, "annual");
  const midAiMonthly = computeScenario(midAiInputs, assumptions, "monthly");

  const livechatMeta = getProductDisplayMeta("livechat");
  const helpdeskMeta = getProductDisplayMeta("helpdesk");
  const livechat = catalog.products.livechat;
  const text = catalog.products.text;

  const lDefault = totalFor("livechat", defaultMonthly);
  const lDefaultAnnual = totalFor("livechat", defaultAnnual);
  const lGrowth = totalFor("livechat", growthMonthly);
  const hDefault = totalFor("helpdesk", defaultMonthly);
  const hDefaultAnnual = totalFor("helpdesk", defaultAnnual);
  const hGrowth = totalFor("helpdesk", growthMonthly);
  const hMidAi = totalFor("helpdesk", midAiMonthly);

  const answerCapsule = `Same family, same headline seat rates — and a ${usd.format(hDefault - lDefault)} modeled gap at the default scenario. On ${inputs.tickets.toLocaleString("en-US")} tickets a month, ${inputs.aiRate}% AI resolution and ${inputs.seats} seats, LiveChat models at ${usd.format(lDefault)} per month on monthly billing, because its record includes AI agents in the per-seat plan. HelpDesk models at ${usd.format(hDefault)}: it reuses Text's unified pricing, where AI resolutions are included only up to a small allowance and then bought in packs of ${text.aiPacks.size} — and at a ${inputs.aiRate}% AI rate, the packs are most of the bill. At ${growthInputs.tickets.toLocaleString("en-US")} tickets and ${growthInputs.seats} seats the two model at ${usd.format(lGrowth)} and ${usd.format(hGrowth)}. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "Same family, same seat rates — why $50 vs $396?",
      answer: `The seat rates really are the same in our catalog: both records price ${text.plans.essential.label} at ${usd.format(text.plans.essential.monthlySeatRate)} per seat and ${text.plans.growth.label} at ${usd.format(text.plans.growth.monthlySeatRate)} per seat on monthly billing. The entire modeled difference is the AI line. LiveChat's record includes AI agents in the plan, so its total stops at seats × rate. HelpDesk's record — Text's unified pricing, reused — includes ${text.plans.essential.includedAiResolutions} AI resolutions on ${text.plans.essential.label} and ${text.plans.growth.includedAiResolutions} on ${text.plans.growth.label}, then charges ${usdRate.format(text.aiPacks.rate)} per pack of ${text.aiPacks.size}. The default scenario's ${defaultMonthly.aiResolutions} AI resolutions turn that allowance into most of the ${usd.format(hDefault)} total.`,
    },
    {
      question: "At what AI rate do HelpDesk's packs stop mattering?",
      answer: `When your AI resolutions fit inside the included allowance. At a ${midAiInputs.aiRate}% AI rate on ${inputs.tickets.toLocaleString("en-US")} tickets — ${midAiMonthly.aiResolutions} resolutions, exactly the ${text.plans.growth.label} allowance — HelpDesk models at ${usd.format(hMidAi)} per month: ${text.plans.growth.label} seats with no packs at all. Below that rate the pack line shrinks toward zero; above it, every additional ${text.aiPacks.size} resolutions add a pack. LiveChat's total, by contrast, does not move with the AI rate at all in this model.`,
    },
    {
      question: "Which product is which, in the family's own positioning?",
      answer: `The catalog records position them for different work. LiveChat's record is the chat widget at unified per-seat pricing with AI agents included in every plan. HelpDesk's record is the simple shared inbox for lean teams, at the same unified pricing with AI packs bundled into the model. The pricing records are near-identical; the products are aimed at different front doors — a chat widget on the storefront versus a shared inbox behind it.`,
    },
    {
      question: "Does either side meter tickets?",
      answer: `Neither, in this catalog. The shared Text record behind HelpDesk records tickets as ${text.ticketAllowance} per seat, and LiveChat's record is a pure per-seat price. Ticket volume changes neither total on this page — only seats and, on the HelpDesk side, AI resolution volume. That makes both structurally unlike the Gorgias baseline, which meters tickets above an allowance; our Gorgias comparisons cover that side.`,
    },
    {
      question: "What about Enterprise tiers?",
      answer:
        "LiveChat's record lists an Enterprise plan as custom-priced — recorded without a rate and not modeled, so any Enterprise figure would be a quote, not public pricing. The Text record behind HelpDesk lists Essential and Growth only. Teams quoted an Enterprise rate on either side should compare it against the published per-seat rates modeled here before treating it as a step up.",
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
        name: "LiveChat vs HelpDesk",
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
          Head-to-head / LiveChat vs HelpDesk
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          LiveChat vs HelpDesk: same family, different AI meter
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          These two products publish the same per-seat rates — and model
          totals that are nowhere near each other. The reason is a single
          line in each pricing record: LiveChat includes AI agents in the
          seat price, while HelpDesk, priced from Text&apos;s unified
          record, includes a small AI resolution allowance and sells the
          rest in packs. This page models both on the same scenario and
          isolates that line.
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
                  LiveChat
                  <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                    {detailFor("livechat", defaultMonthly)}
                  </span>
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {livechat.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(lDefault)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(lDefaultAnnual)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(lGrowth)}
                </td>
                <td className="py-4 text-right font-mono">
                  {usd.format(totalFor("livechat", growthAnnual))}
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
          Same seat rates, a {usd.format(hDefault - lDefault)} modeled gap:
          this table is the cleanest demonstration on the site that the AI
          line, not the seat line, is where modern support pricing is
          decided.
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
            <h3 className="font-serif text-lg">
              LiveChat: seat rate, AI included
            </h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              {livechat.notes}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                    <th className="py-2 pr-4 font-medium">Plan</th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Monthly / seat
                    </th>
                    <th className="py-2 text-right font-medium">
                      Annual / seat
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-line">
                    <td className="py-3 pr-4 font-medium">
                      {livechat.plans.essential.label}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">
                      {usd.format(livechat.plans.essential.monthlySeatRate)}
                    </td>
                    <td className="py-3 text-right font-mono">
                      {usd.format(livechat.plans.essential.annualSeatRate)}
                    </td>
                  </tr>
                  <tr className="border-b border-line">
                    <td className="py-3 pr-4 font-medium">
                      {livechat.plans.growth.label}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">
                      {usd.format(livechat.plans.growth.monthlySeatRate)}
                    </td>
                    <td className="py-3 text-right font-mono">
                      {usd.format(livechat.plans.growth.annualSeatRate)}
                    </td>
                  </tr>
                  <tr className="border-b border-line">
                    <td className="py-3 pr-4 font-medium">
                      {livechat.plans.enterprise.label}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">—</td>
                    <td className="py-3 text-right font-mono">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs leading-6 text-muted">
              No AI line follows the seat rate in this record: AI agents are
              included in the plans, and the model selects the cheaper
              published rate, {livechat.plans.essential.label} at the
              recorded prices.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-lg">
              HelpDesk: the same rates, plus packs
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
              Beyond the allowance: packs of {text.aiPacks.size} AI
              resolutions at {usdRate.format(text.aiPacks.rate)} per pack.
              Tickets are recorded as {text.ticketAllowance} per seat. The
              model prices both plans and selects the cheaper per scenario.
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
            <h3 className="font-serif text-lg">Choose LiveChat if…</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Best for:</span>{" "}
              {livechatMeta.bestFor}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {livechatMeta.tradeoffNote}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              The deciding case: a team that expects its AI resolution rate
              to climb. On this record, that climb costs nothing extra —
              which is precisely what the other side of this page charges
              for.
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
              The deciding case: a lean team that wants the shared inbox,
              keeps a modest AI rate inside the included allowance, and
              would rather pay for AI in packs only as automation actually
              grows.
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
            Switching inside the family is mostly a product migration, not a
            pricing migration: the seat rates carry over, and what changes
            is the AI line and the tool your team opens in the morning — a
            chat widget or a shared inbox. Before switching for price,
            measure your AI resolution volume for one real month: if it sits
            inside the {text.plans.growth.label} allowance of{" "}
            {text.plans.growth.includedAiResolutions}, the modeled gap on
            this page largely evaporates.
          </p>
          <p>
            Export ticket and chat history before any trial ends, and run
            both tools in parallel through a busy period. Because the two
            records share a pricing source, a pricing surprise after
            switching almost always traces back to the pack line — check it
            first.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          LiveChat vs HelpDesk FAQ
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
            <h3 className="font-serif text-lg">LiveChat</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              Modeled default: {usd.format(lDefault)} per month.{" "}
              {detailFor("livechat", defaultMonthly)}.
            </p>
            <div className="mt-auto pt-5">
              <VendorCta affiliateKey="livechat" />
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
              Move the AI rate slider and watch the HelpDesk total move while
              the LiveChat total stays put.
            </p>
          </div>
          <div className="border border-line p-5">
            <Link
              href="/livechat-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              LiveChat pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The unified per-seat plans with AI agents included, in full.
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
              The shared-inbox record and the AI pack math behind this page.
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
            href="/gorgias-vs-text"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs Text
          </Link>{" "}
          ·{" "}
          <Link
            href="/livechat-vs-smartsupp"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            LiveChat vs Smartsupp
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
