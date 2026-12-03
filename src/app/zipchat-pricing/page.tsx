import type { Metadata } from "next";
import Link from "next/link";
import AffiliateNotice from "@/components/affiliate-notice";
import JsonLd from "@/components/json-ld";
import {
  calculateZipchat,
  computeScenario,
  getDefaultAssumptions,
  getDefaultInputs,
  getProductDisplayMeta,
  PRICING_LABEL,
  pricingCatalog,
  type ScenarioInputs,
} from "@/lib/pricing/engine";

const catalog = pricingCatalog;
const product = catalog.products.zipchat;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/zipchat-pricing`;
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});

export const metadata: Metadata = {
  title: "Zipchat AI pricing",
  description:
    "Zipchat AI pricing broken down: the AI reply tiers, the replies-per-resolution assumption behind the model, and what the reply layer costs at small-team volumes.",
  alternates: {
    canonical: "/zipchat-pricing",
  },
  openGraph: {
    type: "website",
    url: "/zipchat-pricing",
    title: "Zipchat AI pricing | SupportMargin",
    description:
      "Zipchat AI's reply tiers modeled for 1–5 person Shopify and DTC support teams. Data only — no active partner link.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zipchat AI pricing | SupportMargin",
    description: "Zipchat AI reply tiers, broken down and modeled.",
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

function PendingCta() {
  return (
    <div>
      <button
        type="button"
        disabled
        className="inline-flex cursor-not-allowed items-center justify-center border border-line px-4 py-2 text-xs uppercase tracking-[0.12em] text-muted"
      >
        No active partner link
      </button>
      <p className="mt-3 max-w-xl text-xs leading-5 text-muted">
        Zipchat AI has no active partner link on this site, so this page is
        modeled data only — the figures are published, and there is nothing
        to click through to.
      </p>
    </div>
  );
}

export default function ZipchatPricingPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const monthlyScenario = computeScenario(inputs, assumptions, "monthly");
  const annualScenario = computeScenario(inputs, assumptions, "annual");
  const card = monthlyScenario.comparisons.find((c) => c.key === "zipchat");
  const annualCard = annualScenario.comparisons.find(
    (c) => c.key === "zipchat",
  );
  const gorgias = monthlyScenario.gorgias;
  const meta = getProductDisplayMeta("zipchat");
  const tiers = product.replyTiers;
  const repliesPerResolution = assumptions.zipchatRepliesPerResolution;
  const defaultReplies = monthlyScenario.aiResolutions * repliesPerResolution;
  const defaultResult = calculateZipchat(
    monthlyScenario.aiResolutions,
    false,
    repliesPerResolution,
  );
  const topTier = tiers[tiers.length - 1];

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
      aiResolutions: monthly.aiResolutions,
      replies: monthly.aiResolutions * repliesPerResolution,
      vendorMonthly: monthly.comparisons.find((c) => c.key === "zipchat")
        ?.monthly,
      vendorAnnual: annual.comparisons.find((c) => c.key === "zipchat")
        ?.monthly,
      gorgiasMonthly: monthly.gorgias.monthly,
      gorgiasAnnual: annual.gorgias.monthly,
    };
  });

  const answerCapsule = `Zipchat AI bills by reply tier, not by seat or ticket: the recorded tiers run from ${usd.format(tiers[0].monthlyRate)} a month for ${tiers[0].includedReplies.toLocaleString("en-US")} AI replies to ${usd.format(topTier.monthlyRate)} for ${topTier.includedReplies.toLocaleString("en-US")} replies on monthly billing. Our model converts AI resolutions into replies at an editable ${repliesPerResolution} replies per resolution, so the default scenario (${inputs.tickets.toLocaleString("en-US")} tickets, ${inputs.aiRate}% AI resolution) implies ${defaultReplies.toLocaleString("en-US")} replies and lands on the ${defaultResult.detail.split(" tier")[0]} tier at ${card ? usd.format(card.monthly) : "—"} per month (${annualCard ? usd.format(annualCard.monthly) : "—"} on annual billing). It is an AI reply layer, not a helpdesk: the tier price comes on top of whatever inbox a team keeps. Figures are illustrative modeled estimates verified ${catalog.verifiedAt}; verify live pricing on the vendor site.`;

  const faqItems = [
    {
      question: "How much does Zipchat AI cost at the default modeled volume?",
      answer: `${card ? usd.format(card.monthly) : "—"} per month on monthly billing and ${annualCard ? usd.format(annualCard.monthly) : "—"} on annual billing. That is the tier the model selects for ${defaultReplies.toLocaleString("en-US")} modeled replies (${defaultResult.detail}). Change the replies-per-resolution assumption in the calculator and the selected tier can change with it. These are modeled estimates from public pricing verified ${catalog.verifiedAt}, not quotes.`,
    },
    {
      question: "What counts as an AI reply in this model?",
      answer: `The catalog prices tiers by included AI replies, and our model estimates reply volume as AI resolutions multiplied by ${repliesPerResolution} replies per resolution — an editable assumption, not a vendor definition. At the default scenario that is ${monthlyScenario.aiResolutions.toLocaleString("en-US")} resolutions becoming ${defaultReplies.toLocaleString("en-US")} replies. A store whose conversations run longer or shorter per resolution should adjust the assumption before trusting the tier selection.`,
    },
    {
      question: "What happens when replies exceed the largest recorded tier?",
      answer: `The largest tier in the catalog record is ${topTier.label} at ${topTier.includedReplies.toLocaleString("en-US")} replies for ${usd.format(topTier.monthlyRate)} a month on monthly billing. Beyond that volume the model flags the scenario as beyond the modeled tiers and directs readers to verify custom pricing with the vendor — this catalog records no rate above ${topTier.label}, and this page does not invent one.`,
    },
    {
      question: "Does Zipchat AI replace a helpdesk like Gorgias?",
      answer:
        "No. In our catalog it is an AI reply layer for deflecting repetitive pre-sale questions before they reach agents; it replaces neither human agents nor a helpdesk's Shopify order integration. The honest comparison is narrower: its tier price against the per-resolution AI meter it might reduce, which is the framing the Gorgias comparison section below uses.",
    },
    {
      question: "Why is there no partner link for Zipchat AI?",
      answer:
        "Because no partner link is active for it on this site. The pricing data is published anyway — the figures come from the same public catalog as every other page in this series — but there is no affiliate relationship behind this page, and the disabled button is shown so the absence is visible rather than silent.",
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
        name: "Zipchat AI pricing",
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
          Vendor pricing / Zipchat AI
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Zipchat AI pricing, by reply tier
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          Zipchat AI is the one product in our catalog that bills neither
          per seat nor per ticket: it sells blocks of AI replies in tiers.
          This page lays out the recorded tiers and the assumption that
          connects them to a support scenario — replies per resolution —
          using the same public pricing catalog and model as our calculator.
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
          The reply tiers in the catalog
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. Rates below are the tier rates recorded in our
          pricing catalog (verified {catalog.verifiedAt}). {product.notes}
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Tier</th>
                <th className="py-3 pr-6 text-right font-medium">
                  Included AI replies / month
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Monthly billing
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Annual billing (per month)
                </th>
                <th className="py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((tier) => (
                <tr key={tier.label} className="border-b border-line align-top">
                  <td className="py-4 pr-6 font-medium">{tier.label}</td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {tier.includedReplies.toLocaleString("en-US")}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(tier.monthlyRate)}
                  </td>
                  <td className="py-4 pr-6 text-right font-mono">
                    {usd.format(tier.annualRate)}
                  </td>
                  <td className="py-4 text-xs leading-6 text-muted">
                    {tier.label === topTier.label
                      ? "Largest tier in the catalog record; volume beyond it is outside the modeled tiers."
                      : "Tier selected by modeled reply volume."}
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
        <div className="mt-6">
          <PendingCta />
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="reply-meter"
      >
        <h2
          id="reply-meter"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          How the reply meter works
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            A tier is a ceiling, not a meter that runs: the model estimates
            the month&apos;s AI replies, selects the smallest tier whose
            included replies cover them, and charges that tier&apos;s flat
            rate. The estimate is AI resolutions × {repliesPerResolution}{" "}
            replies per resolution — the model&apos;s editable assumption
            for how many AI replies one resolved conversation takes. At the
            default scenario, {monthlyScenario.aiResolutions.toLocaleString("en-US")}{" "}
            resolutions become {defaultReplies.toLocaleString("en-US")}{" "}
            replies, which the {tiers[0].label} tier&apos;s{" "}
            {tiers[0].includedReplies.toLocaleString("en-US")} replies
            cannot cover, so the model selects the next tier up (
            {defaultResult.detail}).
          </p>
          <p>
            Two properties follow. Inside a tier, extra replies cost
            nothing, so a spiky month that stays under the ceiling is free
            at the margin — the opposite exposure to a per-resolution meter.
            And the assumption does real work: at half the
            replies-per-resolution rate, the same scenario would fit a
            smaller tier, so the honest way to read any total here is
            together with the assumption that produced it. The{" "}
            <Link
              href="/gorgias-cost-calculator"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              calculator
            </Link>{" "}
            exposes that assumption for exactly this reason.
          </p>
          <p>
            What the tier does not buy is a helpdesk. Seats, tickets and
            order actions live in whichever inbox the team keeps; the reply
            layer sits in front of it. Any total on this page is therefore
            an addition to a support stack, not a substitute for one, and
            the comparison below is framed accordingly.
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
          {inputs.aiRate}% and the replies-per-resolution assumption at{" "}
          {repliesPerResolution}, varying only ticket volume and seats. The
          Gorgias-style baseline is shown on the same scenario for scale;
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
                <th className="py-3 pr-6 text-right font-medium">
                  Modeled AI replies
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Zipchat AI (monthly plan)
                </th>
                <th className="py-3 pr-6 text-right font-medium">
                  Zipchat AI (annual plan)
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
                    {row.replies.toLocaleString("en-US")}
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
          The baseline column is a full helpdesk bill; the Zipchat AI column
          is a layer in front of one. They are shown together to size the
          layer against the stack it joins, not as substitutes — the{" "}
          <Link
            href="/gorgias-alternatives"
            className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            Gorgias alternatives
          </Link>{" "}
          page keeps the same distinction in its comparison table.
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
          The break-even question, stated honestly
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>
            The narrow question a reply layer has to answer is whether the
            AI work it absorbs would cost more on the meter it displaces. In
            the default scenario, the Gorgias-style baseline&apos;s AI meter
            alone is {usd.format(gorgias.aiCharges)} per month —{" "}
            {monthlyScenario.aiResolutions.toLocaleString("en-US")}{" "}
            resolutions at the model&apos;s editable per-resolution fee —
            against a {card ? usd.format(card.monthly) : "—"} reply tier
            covering the same scenario&apos;s modeled replies. On those
            modeled terms the tier is the smaller number; on a real invoice
            the comparison depends on the contracted per-resolution fee and
            on how many of the deflected conversations would otherwise have
            become resolutions at all, which no public catalog can settle.
          </p>
          <p>
            What the layer cannot do is reduce the rest of the baseline:
            the tier rate and the ticket overage on human-handled volume
            remain, and the{" "}
            <Link
              href="/blog/001-gorgias-double-billing"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              double-billing breakdown
            </Link>{" "}
            shows how those meters behave in a peak month. A team whose
            problem is the ticket meter itself is shopping for a helpdesk,
            not a reply layer — start from the{" "}
            <Link
              href="/gorgias-pricing"
              className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              Gorgias pricing
            </Link>{" "}
            breakdown and the alternatives modeled there.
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
            A poor fit, on the structure recorded here: teams looking to
            replace their helpdesk rather than deflect volume in front of
            it, and teams whose AI conversations run far longer than the{" "}
            {repliesPerResolution}-replies-per-resolution assumption — their
            real reply volume would push them up the tiers faster than any
            total on this page suggests.
          </p>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Zipchat AI pricing FAQ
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
              rate and replies-per-resolution assumption.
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
              The tier rates, overage rates and per-resolution AI charges
              this layer is compared against.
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
          ·{" "}
          <Link
            href="/helpdesk-pricing"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            HelpDesk
          </Link>{" "}
          · Zipchat AI (this page).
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
