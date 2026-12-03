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
const pageUrl = `${siteUrl}/livechat-vs-zipchat`;
const PAGE_SUB_ID = "livechat-vs-zipchat";
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});

export const metadata: Metadata = {
  title: "LiveChat vs Zipchat AI",
  description:
    "LiveChat vs Zipchat AI modeled on one scenario: AI agents included in a per-seat chat plan against a standalone AI reply layer billed in reply tiers.",
  alternates: {
    canonical: "/livechat-vs-zipchat",
  },
  openGraph: {
    type: "website",
    url: "/livechat-vs-zipchat",
    title: "LiveChat vs Zipchat AI | SupportMargin",
    description:
      "AI bundled with human seats vs AI sold by the reply tier — substitutes or complements? Modeled on one scenario, verified 2026-11.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "LiveChat vs Zipchat AI | SupportMargin",
    description:
      "Bundled AI agents vs a standalone AI reply layer, modeled.",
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

export default function LiveChatVsZipchatPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const growthInputs = { ...inputs, tickets: 3000, seats: 5 };

  const defaultMonthly = computeScenario(inputs, assumptions, "monthly");
  const defaultAnnual = computeScenario(inputs, assumptions, "annual");
  const growthMonthly = computeScenario(growthInputs, assumptions, "monthly");
  const growthAnnual = computeScenario(growthInputs, assumptions, "annual");

  const livechatMeta = getProductDisplayMeta("livechat");
  const zipchatMeta = getProductDisplayMeta("zipchat");
  const livechat = catalog.products.livechat;
  const zipchat = catalog.products.zipchat;

  const lDefault = totalFor("livechat", defaultMonthly);
  const lDefaultAnnual = totalFor("livechat", defaultAnnual);
  const lGrowth = totalFor("livechat", growthMonthly);
  const zDefault = totalFor("zipchat", defaultMonthly);
  const zDefaultAnnual = totalFor("zipchat", defaultAnnual);
  const zGrowth = totalFor("zipchat", growthMonthly);

  const answerCapsule = `These two are only partly substitutes. On one shared scenario — ${inputs.tickets.toLocaleString("en-US")} tickets a month, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats — LiveChat models at ${usd.format(lDefault)} per month on monthly billing: human seats with AI agents included in the plan. Zipchat AI models at ${usd.format(zDefault)}: a standalone AI reply layer with no human seats at all, priced by reply tier. If your question is "which AI do I buy," the honest answer depends on whether anyone still has to staff the conversations the AI does not settle — LiveChat prices that staffing, Zipchat assumes it exists. At ${growthInputs.tickets.toLocaleString("en-US")} tickets and ${growthInputs.seats} seats the two model at ${usd.format(lGrowth)} and ${usd.format(zGrowth)}. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "Are LiveChat and Zipchat AI substitutes or complements?",
      answer:
        "Both, depending on the workload. For repetitive pre-sale questions, they compete: LiveChat's included AI agents and Zipchat's reply layer both aim to settle those conversations without an agent. For everything else — order questions, exceptions, anything needing a human — only one of them is a product at all: Zipchat's record is explicit that it replaces neither human agents nor a helpdesk's order integration, so a store that buys Zipchat still needs seats somewhere. Many stores would run them together, which is why this page prices the layers separately instead of declaring a winner.",
    },
    {
      question: "Why is Zipchat's modeled total the same at both team sizes?",
      answer: `Because tiers step rather than slide. The default scenario's ${defaultMonthly.aiResolutions} AI resolutions become ${(defaultMonthly.aiResolutions * assumptions.zipchatRepliesPerResolution).toLocaleString("en-US")} modeled replies at the ${assumptions.zipchatRepliesPerResolution}-replies-per-resolution assumption, landing in the ${zipchat.replyTiers[1].label} tier. The growth scenario's ${growthMonthly.aiResolutions.toLocaleString("en-US")} resolutions become ${(growthMonthly.aiResolutions * assumptions.zipchatRepliesPerResolution).toLocaleString("en-US")} replies — still inside the same tier's ${zipchat.replyTiers[1].includedReplies.toLocaleString("en-US")} replies. The price does not move until volume crosses a tier boundary, and then it moves by a whole tier.`,
    },
    {
      question: "What does Zipchat not do, on its own record?",
      answer: `It has no human seats and no ticket handling: its catalog coverage is "ai-only", and its trade-off note states it replaces neither human agents nor Gorgias's Shopify order integration. Its recorded role is narrower — deflecting repetitive pre-sale questions before they reach agents. A comparison that stops at the two totals hides that: the ${usd.format(zDefault)} buys a layer, while the ${usd.format(lDefault)} buys the seats the layer deflects work away from, with AI included.`,
    },
    {
      question: "Which side charges per reply?",
      answer: `Only Zipchat, and only by tier. Its recorded tiers are ${zipchat.replyTiers.map((tier) => `${tier.label} at ${usd.format(tier.monthlyRate)} for ${tier.includedReplies.toLocaleString("en-US")} replies`).join(", ")} on monthly billing. LiveChat does not meter replies, resolutions or tickets in this catalog at all — its AI agents are inside the per-seat rate, so its modeled total is the same whether the AI settles ten conversations or a thousand.`,
    },
    {
      question: "What happens beyond Zipchat's highest tier?",
      answer: `The recorded tiers top out at ${zipchat.replyTiers[zipchat.replyTiers.length - 1].includedReplies.toLocaleString("en-US")} replies (${usd.format(zipchat.replyTiers[zipchat.replyTiers.length - 1].monthlyRate)} per month on monthly billing). Beyond that, the model flags the volume as beyond its recorded tiers rather than inventing a price — that store needs a vendor quote. LiveChat has no equivalent ceiling in the model: its total simply follows seat count, with the custom-priced Enterprise plan as the only unmodeled step.`,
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
        name: "LiveChat vs Zipchat AI",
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
          Head-to-head / LiveChat vs Zipchat AI
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          LiveChat vs Zipchat AI: AI inside seats vs a standalone AI layer
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          LiveChat bundles AI agents into a per-seat chat plan staffed by
          humans. Zipchat AI sells the AI on its own, by reply tier, with no
          human seats at all. This page models both on the same tickets, AI
          rate and seats, from the same public pricing catalog — and is
          explicit about the cases where they are complements rather than
          rivals.
        </p>
      </header>

      <AffiliateNotice className="mt-8 max-w-3xl" />

      <p className="mt-3 max-w-3xl text-xs leading-6 text-muted">
        Verify live pricing on vendor site. All amounts shown are modeled
        estimates from editable assumptions, not verified quotes. Zipchat AI
        has no active partner link on this site yet, so it is presented as
        modeled data only.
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
          {inputs.aiRate}% and the replies-per-resolution assumption at{" "}
          {assumptions.zipchatRepliesPerResolution}. The default is{" "}
          {inputs.tickets.toLocaleString("en-US")} tickets with{" "}
          {inputs.seats} seats; the growth scenario is{" "}
          {growthInputs.tickets.toLocaleString("en-US")} tickets with{" "}
          {growthInputs.seats} seats. Read the Zipchat row as the AI layer
          only — no seats are included in it.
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
                  Zipchat AI — no active partner link
                  <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                    {detailFor("zipchat", defaultMonthly)}
                  </span>
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {zipchat.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(zDefault)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(zDefaultAnnual)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(zGrowth)}
                </td>
                <td className="py-4 text-right font-mono">
                  {usd.format(totalFor("zipchat", growthAnnual))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          The totals are not two prices for the same thing: one includes the
          humans, the other is the layer that reduces how much work reaches
          them. Compare them as a stack decision, not a swap.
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
              modeled. The model selects the cheaper published seat rate,{" "}
              {livechat.plans.essential.label} at the recorded prices.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-lg">Zipchat AI: reply tiers</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              {zipchat.notes}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                    <th className="py-2 pr-4 font-medium">Tier</th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Replies incl.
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
                  {zipchat.replyTiers.map((tier) => (
                    <tr key={tier.label} className="border-b border-line">
                      <td className="py-3 pr-4 font-medium">{tier.label}</td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {tier.includedReplies.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {usd.format(tier.monthlyRate)}
                      </td>
                      <td className="py-3 text-right font-mono">
                        {usd.format(tier.annualRate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs leading-6 text-muted">
              The tier is a ceiling, not a meter: the bill does not rise
              inside a tier, and it steps rather than slides when reply
              volume crosses into the next one.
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
              In short: you need the seats anyway, and bundling the AI into
              the seat rate makes its cost a known constant instead of a
              volume decision.
            </p>
          </div>
          <div className="border-t border-line pt-5">
            <h3 className="font-serif text-lg">Choose Zipchat AI if…</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Best for:</span>{" "}
              {zipchatMeta.bestFor}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {zipchatMeta.tradeoffNote}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              In short: your seats already exist in another tool, and the
              problem you are buying your way out of is a flood of repetitive
              pre-sale questions reaching them.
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
          Switching — or stacking
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            Replacing a seat product with Zipchat AI alone leaves the
            human-staffed work unowned: every conversation the AI does not
            settle needs an inbox, and this layer is not one. The realistic
            moves are narrower — add Zipchat in front of existing seats to
            cut the volume reaching them, or consolidate onto LiveChat and
            let its included AI agents absorb the deflection work inside the
            seat rate.
          </p>
          <p>
            Decide with measured volume, not impressions: count one
            month&apos;s repetitive pre-sale questions, estimate replies per
            resolved conversation honestly, and see which Zipchat tier that
            volume lands in. If it lands in the first tier, the layer is
            cheap; if it lands beyond the recorded tiers, the comparison on
            this page no longer prices your store, and a vendor quote has
            to.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          LiveChat vs Zipchat AI FAQ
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
            <h3 className="font-serif text-lg">Zipchat AI</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              Modeled default: {usd.format(zDefault)} per month.{" "}
              {detailFor("zipchat", defaultMonthly)}. Zipchat AI has no
              active partner link on this site yet, so this card is data
              only.
            </p>
            <div className="mt-auto pt-5">
              <VendorCta affiliateKey="zipchat" />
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
              rate and replies-per-resolution assumption.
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
              href="/zipchat-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Zipchat AI pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The reply tiers and break-even math behind the Zipchat total
              on this page.
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-sm leading-7 text-muted">
          More head-to-head comparisons:{" "}
          <Link
            href="/gorgias-vs-zipchat"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs Zipchat AI
          </Link>{" "}
          ·{" "}
          <Link
            href="/livechat-vs-smartsupp"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            LiveChat vs Smartsupp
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
