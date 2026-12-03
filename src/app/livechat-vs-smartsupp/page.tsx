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
const pageUrl = `${siteUrl}/livechat-vs-smartsupp`;
const PAGE_SUB_ID = "livechat-vs-smartsupp";
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});

export const metadata: Metadata = {
  title: "LiveChat vs Smartsupp",
  description:
    "LiveChat vs Smartsupp modeled on one scenario: both bill per seat, but one includes AI agents in the seat rate and the other sells AI in chat packs.",
  alternates: {
    canonical: "/livechat-vs-smartsupp",
  },
  openGraph: {
    type: "website",
    url: "/livechat-vs-smartsupp",
    title: "LiveChat vs Smartsupp | SupportMargin",
    description:
      "Two seat-based structures with opposite AI pricing, modeled on the same tickets, AI rate and seats, using public pricing verified 2026-11.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "LiveChat vs Smartsupp | SupportMargin",
    description:
      "Per-seat pricing, two ways of charging for AI, modeled.",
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

export default function LiveChatVsSmartsuppPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const growthInputs = { ...inputs, tickets: 3000, seats: 5 };
  const noAiInputs = { ...inputs, aiRate: 0 };

  const defaultMonthly = computeScenario(inputs, assumptions, "monthly");
  const defaultAnnual = computeScenario(inputs, assumptions, "annual");
  const growthMonthly = computeScenario(growthInputs, assumptions, "monthly");
  const growthAnnual = computeScenario(growthInputs, assumptions, "annual");
  const noAiMonthly = computeScenario(noAiInputs, assumptions, "monthly");

  const livechatMeta = getProductDisplayMeta("livechat");
  const smartsuppMeta = getProductDisplayMeta("smartsupp");
  const livechat = catalog.products.livechat;
  const smartsupp = catalog.products.smartsupp;

  const lDefault = totalFor("livechat", defaultMonthly);
  const lDefaultAnnual = totalFor("livechat", defaultAnnual);
  const lGrowth = totalFor("livechat", growthMonthly);
  const sDefault = totalFor("smartsupp", defaultMonthly);
  const sDefaultAnnual = totalFor("smartsupp", defaultAnnual);
  const sGrowth = totalFor("smartsupp", growthMonthly);
  const lNoAi = totalFor("livechat", noAiMonthly);
  const sNoAi = totalFor("smartsupp", noAiMonthly);

  const answerCapsule = `Both of these bill per seat — and that is where the similarity ends. On one shared scenario — ${inputs.tickets.toLocaleString("en-US")} tickets a month, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats — LiveChat models at ${usd.format(lDefault)} per month on monthly billing, because its seat rate includes AI agents. Smartsupp models at ${usd.format(sDefault)}: a cheaper seat plan, plus ${Math.ceil(defaultMonthly.aiResolutions / smartsupp.aiPacks.size)} ${smartsupp.aiPacks.label}s bought separately for the scenario's AI chats. At ${growthInputs.tickets.toLocaleString("en-US")} tickets and ${growthInputs.seats} seats the two model at ${usd.format(lGrowth)} and ${usd.format(sGrowth)} — the pack line, not the seat line, drives Smartsupp's growth. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "Both are per-seat — why do the totals differ?",
      answer: `Because of how each treats AI. LiveChat's record includes AI agents in the per-seat plan, so its default total is simply ${inputs.seats} seats at the selected ${livechat.plans.essential.label} rate: ${usd.format(lDefault)}. Smartsupp's seat plan is cheaper, but AI chats are sold separately in ${smartsupp.aiPacks.label}s of ${smartsupp.aiPacks.size}; the default scenario's ${defaultMonthly.aiResolutions} AI chats take ${Math.ceil(defaultMonthly.aiResolutions / smartsupp.aiPacks.size)} packs, which is most of the ${usd.format(sDefault)} total. Same billing family, opposite AI pricing.`,
    },
    {
      question: "Which is cheaper if we use no AI at all?",
      answer: `Smartsupp. At a ${noAiInputs.aiRate}% AI rate on the same ${inputs.tickets.toLocaleString("en-US")} tickets and ${inputs.seats} seats, Smartsupp models at ${usd.format(sNoAi)} per month — the ${smartsupp.seatPlans.plus.label} seat plan with no packs — against ${usd.format(lNoAi)} for LiveChat. The ranking on this page flips with the AI rate: Smartsupp wins when AI volume is near zero, and LiveChat's included-AI seat rate wins once the pack count climbs. Any verdict that ignores your AI rate is ignoring the deciding variable.`,
    },
    {
      question: "How do seat limits work on each side?",
      answer: `Differently. Smartsupp's record is tiered seat plans with caps — ${smartsupp.seatPlans.solo.label} up to ${smartsupp.seatPlans.solo.maxSeats} seat, ${smartsupp.seatPlans.plus.label} up to ${smartsupp.seatPlans.plus.maxSeats}, ${smartsupp.seatPlans.expert.label} up to ${smartsupp.seatPlans.expert.maxSeats}, with extra seats beyond that modeled at a per-seat rate — so crossing a cap steps the plan up. LiveChat's record is a flat per-seat rate with no plan cap in the model: the total is seats multiplied by the selected rate, and it steps only when headcount does.`,
    },
    {
      question: "Which scales better at five seats?",
      answer: `On modeled cost, LiveChat — and the reason is the packs again. At ${growthInputs.seats} seats and ${growthInputs.tickets.toLocaleString("en-US")} tickets, LiveChat models at ${usd.format(lGrowth)} per month, still a pure seat multiplication. Smartsupp models at ${usd.format(sGrowth)}: the ${smartsupp.seatPlans.expert.label} seat plan plus ${Math.ceil(growthMonthly.aiResolutions / smartsupp.aiPacks.size)} AI packs for ${growthMonthly.aiResolutions.toLocaleString("en-US")} AI chats. The seat bases are comparable; the AI line is not.`,
    },
    {
      question: "What about Shopify order work?",
      answer:
        "Neither record claims Gorgias's depth. Both catalog records note Shopify sidebar order actions as shallower than Gorgias — Smartsupp's as a trade-off of its fixed seat plans, LiveChat's alongside its per-seat predictability. If in-sidebar refunds and order edits are the center of your support work, this comparison is between two chat-first tools, and our Gorgias comparisons are the relevant ones.",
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
        name: "LiveChat vs Smartsupp",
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
          Head-to-head / LiveChat vs Smartsupp
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          LiveChat vs Smartsupp: two seat plans, two ways to charge for AI
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          Both products bill per seat and neither meters tickets. The
          difference is AI: LiveChat includes AI agents in the seat rate,
          while Smartsupp keeps the seat plan cheap and sells AI chats in
          packs. This page models both on the same tickets, AI rate and
          seats, from the same public pricing catalog — and shows the AI
          rate at which the ranking flips.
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
                  Smartsupp
                  <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                    {detailFor("smartsupp", defaultMonthly)}
                  </span>
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {smartsupp.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(sDefault)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(sDefaultAnnual)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(sGrowth)}
                </td>
                <td className="py-4 text-right font-mono">
                  {usd.format(totalFor("smartsupp", growthAnnual))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          At the default scenario LiveChat models{" "}
          {usd.format(sDefault - lDefault)} lower per month — entirely
          because of the AI packs in Smartsupp&apos;s total. At a zero AI
          rate the order reverses, as the FAQ works through.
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
              Enterprise is custom-priced, recorded without a rate and not
              modeled. The model selects the cheaper published seat rate,
              which at the recorded rates is{" "}
              {livechat.plans.essential.label}.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-lg">
              Smartsupp: seat plan plus AI packs
            </h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              {smartsupp.notes}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                    <th className="py-2 pr-4 font-medium">Seat plan</th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Max seats
                    </th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Monthly
                    </th>
                    <th className="py-2 text-right font-medium">
                      Annual / mo
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      smartsupp.seatPlans.solo,
                      smartsupp.seatPlans.plus,
                      smartsupp.seatPlans.expert,
                    ] as const
                  ).map((plan) => (
                    <tr key={plan.label} className="border-b border-line">
                      <td className="py-3 pr-4 font-medium">{plan.label}</td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {plan.maxSeats}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {usd.format(plan.monthlyRate)}
                      </td>
                      <td className="py-3 text-right font-mono">
                        {usd.format(plan.annualRate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs leading-6 text-muted">
              The {smartsupp.aiPacks.label} adds{" "}
              {usd.format(smartsupp.aiPacks.monthlyRate)} per{" "}
              {smartsupp.aiPacks.size} AI chats (
              {usd.format(smartsupp.aiPacks.annualRate)} on annual billing),
              bought in whole packs. Human chats are unlimited on the seat
              plans in this record.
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
          </div>
          <div className="border-t border-line pt-5">
            <h3 className="font-serif text-lg">Choose Smartsupp if…</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Best for:</span>{" "}
              {smartsuppMeta.bestFor}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {smartsuppMeta.tradeoffNote}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              A poor fit, on the structure recorded here: a team whose AI
              chat volume is large and growing — its pack line will quietly
              become the main bill, priced per {smartsupp.aiPacks.size} chats
              whether or not each pack is fully used.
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
            This is the gentlest switch in the series — same billing family,
            no change of meter for the human side. The work is in the AI
            line: moving to Smartsupp means forecasting AI chat volume in
            packs of {smartsupp.aiPacks.size}; moving to LiveChat means the
            AI line disappears into the seat rate and the forecast becomes
            headcount only.
          </p>
          <p>
            Check your seat count against Smartsupp&apos;s plan caps before
            comparing totals — a team of four is priced on the{" "}
            {smartsupp.seatPlans.expert.label} plan, not the{" "}
            {smartsupp.seatPlans.plus.label} plan its headline suggests.
            Export chat history and customer records before the trial ends,
            and run both tools in parallel through one busy period so the
            pack count you budget on is measured, not guessed.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          LiveChat vs Smartsupp FAQ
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
            <h3 className="font-serif text-lg">Smartsupp</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              Modeled default: {usd.format(sDefault)} per month.{" "}
              {detailFor("smartsupp", defaultMonthly)}.
            </p>
            <div className="mt-auto pt-5">
              <VendorCta affiliateKey="smartsupp" />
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
              rate and seats — the AI rate decides this comparison.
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
              href="/smartsupp-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Smartsupp pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The seat plans, plan caps and Mira AI pack math behind this
              page.
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-sm leading-7 text-muted">
          More head-to-head comparisons:{" "}
          <Link
            href="/gorgias-vs-livechat"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs LiveChat
          </Link>{" "}
          ·{" "}
          <Link
            href="/gorgias-vs-smartsupp"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs Smartsupp
          </Link>{" "}
          ·{" "}
          <Link
            href="/livechat-vs-zipchat"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            LiveChat vs Zipchat AI
          </Link>
          . Both tools also appear in the{" "}
          <Link
            href="/gorgias-alternatives"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias alternatives
          </Link>{" "}
          modeled set.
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
