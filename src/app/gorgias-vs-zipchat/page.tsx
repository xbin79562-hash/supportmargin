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
const pageUrl = `${siteUrl}/gorgias-vs-zipchat`;
const PAGE_SUB_ID = "gorgias-vs-zipchat";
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
  title: "Gorgias vs Zipchat AI",
  description:
    "Gorgias vs Zipchat AI is not a like-for-like swap: a full helpdesk with per-ticket and per-resolution meters, against an AI reply layer billed in reply tiers. Modeled on one scenario.",
  alternates: {
    canonical: "/gorgias-vs-zipchat",
  },
  openGraph: {
    type: "website",
    url: "/gorgias-vs-zipchat",
    title: "Gorgias vs Zipchat AI | SupportMargin",
    description:
      "A helpdesk and an AI reply layer modeled on the same tickets and AI rate, using public pricing verified 2026-11.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Gorgias vs Zipchat AI | SupportMargin",
    description:
      "Helpdesk meters vs AI reply tiers, modeled side by side.",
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
  if (key === "gorgias") {
    const g = scenario.gorgias;
    return `${g.tier.label} tier selected · ${usd.format(g.rate)} tier rate + ${usd.format(g.ticketOverage)} ticket overage + ${usd.format(g.aiCharges)} AI resolution charges`;
  }
  return scenario.comparisons.find((card) => card.key === key)?.detail ?? "";
}

export default function GorgiasVsZipchatPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const growthInputs = { ...inputs, tickets: 3000, seats: 5 };

  const defaultMonthly = computeScenario(inputs, assumptions, "monthly");
  const defaultAnnual = computeScenario(inputs, assumptions, "annual");
  const growthMonthly = computeScenario(growthInputs, assumptions, "monthly");
  const growthAnnual = computeScenario(growthInputs, assumptions, "annual");

  const gorgiasMeta = getProductDisplayMeta("gorgias");
  const zipchatMeta = getProductDisplayMeta("zipchat");
  const zipchat = catalog.products.zipchat;
  const gorgiasTiers = catalog.products.gorgias.tiers;

  const gDefault = totalFor("gorgias", defaultMonthly);
  const gDefaultAnnual = totalFor("gorgias", defaultAnnual);
  const gGrowth = totalFor("gorgias", growthMonthly);
  const zDefault = totalFor("zipchat", defaultMonthly);
  const zDefaultAnnual = totalFor("zipchat", defaultAnnual);
  const zGrowth = totalFor("zipchat", growthMonthly);

  const answerCapsule = `This is not a like-for-like comparison, and the totals should not be read as one. On one shared scenario — ${inputs.tickets.toLocaleString("en-US")} tickets a month, ${inputs.aiRate}% AI resolution, ${inputs.seats} seats — the Gorgias-style baseline, a full helpdesk, models at ${usd.format(gDefault)} per month on monthly billing. Zipchat AI, an AI reply layer with no human seats, models at ${usd.format(zDefault)} for the same scenario's AI volume. The honest question is not which replaces the other — Zipchat replaces neither agents nor a helpdesk — but what each meter charges for, and whether your store's problem is pre-sale questions or post-sale support. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "Can Zipchat AI replace Gorgias?",
      answer:
        "No, and the catalog record says so in plain terms: Zipchat AI is an AI reply layer for deflecting repetitive pre-sale questions before they reach agents; it replaces neither human agents nor Gorgias's Shopify order integration, and it is not a full helpdesk. A team that cancels a helpdesk for an AI reply layer still needs somewhere for the unresolved conversations — and every order question the AI cannot settle — to go.",
    },
    {
      question: "Both charge for AI — what is the difference?",
      answer: `The unit and the container differ. Gorgias charges per AI resolution, inside the helpdesk bill, on top of a per-ticket meter: in the default scenario that AI meter is ${usd.format(defaultMonthly.gorgias.aiCharges)} at the modeled fee of ${usdRate.format(assumptions.aiFeeMonthly)} per resolution. Zipchat charges by reply tier — a fixed price for an allowance of AI replies (the model assumes ${assumptions.zipchatRepliesPerResolution} replies per AI-resolved conversation). One is a meter that settles after the month; the other is a tier chosen before it.`,
    },
    {
      question: `What does the ${assumptions.zipchatRepliesPerResolution}-replies assumption do to the Zipchat total?`,
      answer: `It decides the tier. The default scenario has ${defaultMonthly.aiResolutions} AI resolutions; at ${assumptions.zipchatRepliesPerResolution} replies each, that is ${(defaultMonthly.aiResolutions * assumptions.zipchatRepliesPerResolution).toLocaleString("en-US")} modeled replies, which lands in the ${zipchat.replyTiers[1].label} tier at ${usd.format(zDefault)} per month. A store whose conversations settle in one reply would model one tier lower; a store with long back-and-forth threads, higher. The assumption is editable in the calculator, and this is the page where it matters most.`,
    },
    {
      question: "What happens past the highest Zipchat tier?",
      answer: `The recorded tiers top out at ${zipchat.replyTiers[zipchat.replyTiers.length - 1].includedReplies.toLocaleString("en-US")} replies. The growth scenario on this page — ${growthMonthly.aiResolutions.toLocaleString("en-US")} AI resolutions, ${(growthMonthly.aiResolutions * assumptions.zipchatRepliesPerResolution).toLocaleString("en-US")} modeled replies — still lands inside the ${zipchat.replyTiers[1].label} tier, which is why Zipchat's modeled total is flat at ${usd.format(zGrowth)} while the Gorgias total climbs to ${usd.format(gGrowth)}. Beyond the top tier the model flags the volume as beyond its recorded tiers rather than inventing a price; that volume needs a vendor quote.`,
    },
    {
      question: "Which fits a store drowning in pre-sale questions?",
      answer: `That is the workload Zipchat's record describes: deflecting repetitive pre-sale questions before they reach agents. A store whose pain is post-sale — refunds, order edits, delivery disputes handled inside the helpdesk — is describing Gorgias's recorded strength instead. Many stores have both problems; the products are then complements, and the real comparison is the AI layer's tier price against the helpdesk's per-resolution AI meter for the same deflection work.`,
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
        name: "Gorgias vs Zipchat AI",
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
          Head-to-head / Gorgias vs Zipchat AI
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Gorgias vs Zipchat AI: a helpdesk vs an AI reply layer
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          These two products sit at different layers of a support stack.
          Gorgias is a full helpdesk that meters tickets and AI resolutions.
          Zipchat AI is an AI reply layer that meters replies in tiers and
          has no human seats at all. They are modeled here on the same
          scenario because buyers compare their prices — but the sections
          below are explicit about what the smaller total leaves out.
        </p>
      </header>

      <AffiliateNotice className="mt-8 max-w-3xl" />

      <p className="mt-3 max-w-3xl text-xs leading-6 text-muted">
        Verify live pricing on vendor site. All amounts shown are modeled
        estimates from editable assumptions, not verified quotes. Gorgias
        carries no partner link on this site, and Zipchat AI has no active
        partner link yet, so it is presented as modeled data only.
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
          {growthInputs.seats} seats. Read the Zipchat row as the price of
          the AI layer only — no seats, no helpdesk.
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
                  Gorgias (modeled baseline)
                  <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                    {detailFor("gorgias", defaultMonthly)}
                  </span>
                </td>
                <td className="py-4 pr-6 font-mono text-xs text-muted">
                  {catalog.products.gorgias.billingModel}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(gDefault)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(gDefaultAnnual)}
                </td>
                <td className="py-4 pr-6 text-right font-mono">
                  {usd.format(gGrowth)}
                </td>
                <td className="py-4 text-right font-mono">
                  {usd.format(totalFor("gorgias", growthAnnual))}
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
          The {usd.format(gDefault - zDefault)} modeled gap at the default
          scenario is mostly the price of everything Zipchat does not do:
          seats, ticket handling and order workflows still have to exist
          somewhere, on someone&apos;s bill.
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
              Gorgias: helpdesk tiers plus two meters
            </h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              {catalog.products.gorgias.notes} The recorded tiers are:
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                    <th className="py-2 pr-4 font-medium">Tier</th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Monthly
                    </th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Annual / mo
                    </th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Tickets incl.
                    </th>
                    <th className="py-2 text-right font-medium">Overage</th>
                  </tr>
                </thead>
                <tbody>
                  {gorgiasTiers.map((tier) => (
                    <tr key={tier.id} className="border-b border-line">
                      <td className="py-3 pr-4 font-medium">{tier.label}</td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {usd.format(tier.monthlyRate)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {tier.monthlyOnly
                          ? "—"
                          : usd.format(tier.annualRate)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono">
                        {tier.includedTickets.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 text-right font-mono">
                        {usdRate.format(tier.overagePerTicket)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs leading-6 text-muted">
              AI resolutions are modeled on top at{" "}
              {usdRate.format(assumptions.aiFeeMonthly)} per resolution on
              monthly billing ({usdRate.format(assumptions.aiFeeAnnual)} on
              annual billing) — an editable assumption in the calculator.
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
              inside a tier, and it steps rather than slides when volume
              crosses into the next one.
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
            <h3 className="font-serif text-lg">Choose Gorgias if…</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Best for:</span>{" "}
              {gorgiasMeta.bestFor}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              <span className="font-medium text-ink">Trade-off:</span>{" "}
              {gorgiasMeta.tradeoffNote}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted">
              In short: your problem is the support operation itself — tickets,
              agents and order workflows in one place — and you accept usage
              meters as the price of that depth.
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
              In short: your problem is a flood of repetitive pre-sale
              questions, and a helpdesk — this one or another — already exists
              behind the layer for everything the AI does not settle.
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
          Layering, not switching
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            There is no migration path between these two, because they do
            different jobs. Adding Zipchat AI in front of an existing
            helpdesk is a layering decision: measure your pre-sale question
            volume first, estimate replies per resolved conversation
            honestly, and check which tier that volume actually lands in —
            the tier boundaries, not the headline price, decide the real
            cost.
          </p>
          <p>
            Removing Gorgias is a separate decision with a separate
            destination: a helpdesk has to receive the tickets, agents and
            order workflows. Our{" "}
            <Link
              href="/gorgias-alternatives"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias alternatives
            </Link>{" "}
            page models the five helpdesk-class replacements; Zipchat AI is
            deliberately not counted among them.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Gorgias vs Zipchat AI FAQ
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
            <h3 className="font-serif text-lg">Gorgias</h3>
            <p className="mt-2 text-sm leading-7 text-muted">
              Modeled default: {usd.format(gDefault)} per month. Gorgias is
              this site&apos;s modeled baseline and carries no partner link;
              the pricing breakdown is the next step.
            </p>
            <div className="mt-auto pt-5">
              <Link
                href="/gorgias-pricing"
                className="inline-flex items-center gap-1.5 border border-line px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-ink hover:bg-highlight"
              >
                Gorgias pricing breakdown
              </Link>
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
              href="/zipchat-pricing"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Zipchat AI pricing →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              The reply tiers and the break-even math behind the Zipchat
              total on this page.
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
              The five helpdesk-class replacements, modeled on the same
              scenario.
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
            href="/livechat-vs-zipchat"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            LiveChat vs Zipchat AI
          </Link>{" "}
          ·{" "}
          <Link
            href="/gorgias-vs-smartsupp"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            Gorgias vs Smartsupp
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
