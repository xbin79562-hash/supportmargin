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
  type ComparisonKey,
  type ProductKey,
  type ScenarioInputs,
} from "@/lib/pricing/engine";

const catalog = pricingCatalog;
const siteUrl = "https://supportmargin.com";
const pageUrl = `${siteUrl}/best-helpdesk-for-shopify`;
const PAGE_SUB_ID = "best-helpdesk-for-shopify";
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});

export const metadata: Metadata = {
  title: "Best helpdesk for Shopify",
  description:
    "Six helpdesks modeled at three Shopify store sizes on one public pricing catalog: which tool the model puts first for solo, small and growing teams, what each pick leaves out, and a decision checklist.",
  alternates: {
    canonical: "/best-helpdesk-for-shopify",
  },
  openGraph: {
    type: "website",
    url: "/best-helpdesk-for-shopify",
    title: "Best helpdesk for Shopify | SupportMargin",
    description:
      "Modeled helpdesk recommendations by store size for 1–5 person Shopify and DTC teams, with the ranking method published and commissions disclosed.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Best helpdesk for Shopify | SupportMargin",
    description:
      "Helpdesk picks by store size, modeled on one pricing catalog.",
  },
};

const sizeBands: Array<{
  id: string;
  label: string;
  tickets: number;
  seats: number;
  profile: string;
}> = [
  {
    id: "getting-started",
    label: "Getting started",
    tickets: 300,
    seats: 1,
    profile:
      "A solo operator or founder-led store, where support is one person's side job and the tool bill has to stay smaller than the time it saves.",
  },
  {
    id: "small-team",
    label: "Small team (model default)",
    tickets: 1000,
    seats: 2,
    profile:
      "A two-seat team with daily ticket flow, where volume swings between ordinary weeks and campaign peaks start to matter more than the sticker price.",
  },
  {
    id: "growing-store",
    label: "Growing store",
    tickets: 3000,
    seats: 5,
    profile:
      "A five-seat team at sustained volume, where the billing structure — per ticket, per seat or per AI reply — decides the bill more than any plan's headline rate.",
  },
];

type BandRow = {
  key: ProductKey | ComparisonKey | "gorgias";
  label: string;
  monthly: number;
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

export default function BestHelpdeskForShopifyPage() {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();

  const bands = sizeBands.map((band) => {
    const scenarioInputs: ScenarioInputs = {
      ...inputs,
      tickets: band.tickets,
      seats: band.seats,
    };
    const scenario = computeScenario(scenarioInputs, assumptions, "monthly");
    const rows: BandRow[] = [
      {
        key: "gorgias",
        label: catalog.products.gorgias.name,
        monthly: scenario.gorgias.monthly,
      },
      ...scenario.comparisons.map((card) => ({
        key: card.key as ComparisonKey,
        label: card.label,
        monthly: card.monthly,
      })),
    ];
    const sorted = [...rows].sort((a, b) => a.monthly - b.monthly);
    const alternatives = sorted.filter((row) => row.key !== "gorgias");
    const pick = alternatives[0];
    const runnerUp = alternatives[1];
    return { band, scenario, rows, sorted, pick, runnerUp };
  });

  const defaultBand = bands[1];
  const pickMeta = (key: BandRow["key"]) =>
    getProductDisplayMeta(key as ProductKey);

  const answerCapsule = `There is no single best helpdesk for Shopify — the modeled winner changes with store size, because each tool meters cost differently. On our shared scenario (${inputs.aiRate}% AI resolution, monthly billing), the lowest modeled alternative is ${defaultBand.pick.label} at the small-team size (${defaultBand.band.tickets.toLocaleString("en-US")} tickets, ${defaultBand.band.seats} seats) at ${usd.format(defaultBand.pick.monthly)} per month, against a ${usd.format(defaultBand.scenario.gorgias.monthly)} Gorgias-style baseline whose premium buys the deepest Shopify order integration in the catalog. Rankings on this page are sorted by modeled cost and catalog fit notes only; commissions do not change the order. Figures verified ${catalog.verifiedAt}; verify live pricing on vendor sites.`;

  const faqItems = [
    {
      question: "Which helpdesk is cheapest for a Shopify store in the model?",
      answer: `It depends on the size band, which is the point of this page. At ${bands[0].band.tickets} tickets and ${bands[0].band.seats} seat, ${bands[0].pick.label} models lowest at ${usd.format(bands[0].pick.monthly)} per month; at ${bands[1].band.tickets.toLocaleString("en-US")} tickets and ${bands[1].band.seats} seats, ${bands[1].pick.label} at ${usd.format(bands[1].pick.monthly)}; at ${bands[2].band.tickets.toLocaleString("en-US")} tickets and ${bands[2].band.seats} seats, ${bands[2].pick.label} at ${usd.format(bands[2].pick.monthly)}. The Gorgias-style baseline is the most expensive row in all three bands (${usd.format(bands[0].scenario.gorgias.monthly)}, ${usd.format(bands[1].scenario.gorgias.monthly)} and ${usd.format(bands[2].scenario.gorgias.monthly)}) because its ticket and AI meters scale with volume. Cheapest is a modeled cost ranking, not a quality verdict — each card states what its total leaves out.`,
    },
    {
      question: "When does per-seat pricing beat per-ticket pricing?",
      answer:
        "When ticket volume swings but headcount stays flat. A per-seat bill is set by team size, so a peak month costs the same as a quiet one; a per-ticket bill follows volume in both directions, which is cheaper in quiet months and punishing in peak ones. In the model, that crossover is visible in the growing-store band, where the baseline's usage meters are most of its bill while the seat-based rows barely move between bands relative to volume.",
    },
    {
      question: "If Gorgias models most expensive, why do stores still pick it?",
      answer: `Because the model prices billing structure, not workflow depth. The catalog's fit note for the baseline reads: "${catalog.products.gorgias.bestFor}" Its trade-off is equally explicit: "${catalog.products.gorgias.tradeoffNote}" A store whose agents live in the Shopify sidebar — refunds, order edits, subscription changes — may rationally pay the metered premium; a store answering mostly pre-sale questions usually should not.`,
    },
    {
      question: "Do affiliate commissions change these rankings?",
      answer:
        "No. The ranking on this page is a sort by modeled monthly cost at each size band, with fit notes quoted from the pricing catalog. Commissions do not enter the sort, the model or any figure, and one modeled product (Zipchat AI) is presented as data only because no partner link is active for it. The full disclosure explains what we earn and from whom.",
    },
    {
      question: "How should I verify a pick before switching?",
      answer:
        "Re-run your own volume, AI rate and seats in the Gorgias cost calculator, then confirm the live plan name, included allowance, AI treatment and overage rate on the vendor's pricing page — every catalog record links to it. Migrate with a parallel period on your highest-volume channel first; the alternatives page carries the full switching checklist.",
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
        name: "Best helpdesk for Shopify",
        item: pageUrl,
      },
    ],
  };

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${pageUrl}#shortlist`,
    name: "Modeled helpdesk shortlist for Shopify stores, by size band",
    itemListElement: bands.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: `${entry.band.label}: ${entry.pick.label}`,
    })),
  };

  const productKeys: Array<{
    key: ProductKey;
    pricingHref: string;
  }> = [
    { key: "smartsupp", pricingHref: "/smartsupp-pricing" },
    { key: "livechat", pricingHref: "/livechat-pricing" },
    { key: "text", pricingHref: "/text-pricing" },
    { key: "helpdesk", pricingHref: "/helpdesk-pricing" },
    { key: "zipchat", pricingHref: "/zipchat-pricing" },
    { key: "gorgias", pricingHref: "/gorgias-pricing" },
  ];

  return (
    <article className="py-16 sm:py-20">
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={itemListSchema} />

      <header className="max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">
          Buying guide / Shopify helpdesks
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Best helpdesk for Shopify, by store size
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted">
          “Best” is a size question before it is a product question. This page
          models all six catalog products at three store sizes on the same
          scenario, sorts each band by modeled cost, and quotes the
          catalog&apos;s own fit notes for what the totals cannot show.
        </p>
      </header>

      <AffiliateNotice className="mt-8 max-w-3xl" />

      <p className="mt-3 max-w-3xl text-xs leading-6 text-muted">
        Verify live pricing on vendor site. All amounts shown are modeled
        estimates from editable assumptions, not verified quotes.
        Recommendations are sorted by modeled cost and catalog fit; partner
        commissions do not change the order.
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

      {bands.map(({ band, scenario, rows, pick, runnerUp }) => {
        const meta = pickMeta(pick.key);
        const runnerMeta = pickMeta(runnerUp.key);
        return (
          <section
            key={band.id}
            className="mt-16 border-t border-line pt-10"
            aria-labelledby={`band-${band.id}`}
          >
            <h2
              id={`band-${band.id}`}
              className="font-serif text-2xl tracking-tight sm:text-3xl"
            >
              {band.label}: {band.tickets.toLocaleString("en-US")} tickets,{" "}
              {band.seats} {band.seats === 1 ? "seat" : "seats"}
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
              {band.profile}
            </p>
            <div className="mt-6 max-w-3xl border border-line p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                Lowest modeled cost in this band
              </p>
              <p className="mt-2 font-serif text-xl">
                {pick.label} — {usd.format(pick.monthly)} per month
              </p>
              {meta.bestFor ? (
                <p className="mt-3 text-sm leading-7 text-muted">
                  Why it fits: {meta.bestFor}
                </p>
              ) : null}
              {meta.tradeoffNote ? (
                <p className="mt-2 text-sm leading-7 text-muted">
                  Watch out: {meta.tradeoffNote}
                </p>
              ) : null}
              <p className="mt-3 text-sm leading-7 text-muted">
                Runner-up: {runnerUp.label} at {usd.format(runnerUp.monthly)}{" "}
                per month.
                {runnerMeta.bestFor ? ` ${runnerMeta.bestFor}` : ""}
              </p>
              <p className="mt-3 text-sm leading-7 text-muted">
                The Gorgias-style baseline models at{" "}
                {usd.format(scenario.gorgias.monthly)} in this band. Pay that
                premium only if your agents work inside the Shopify sidebar
                all day — order edits, refunds and subscription changes are
                what the baseline&apos;s fit note claims, and its meters are
                what you pay for them.
              </p>
            </div>
            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                    <th className="py-3 pr-6 font-medium">Product</th>
                    <th className="py-3 pr-6 text-right font-medium">
                      Modeled monthly cost
                    </th>
                    <th className="py-3 text-right font-medium">
                      vs lowest in band
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...rows]
                    .sort((a, b) => a.monthly - b.monthly)
                    .map((row) => (
                      <tr
                        key={row.key}
                        className="border-b border-line align-top"
                      >
                        <td className="py-4 pr-6 font-medium">{row.label}</td>
                        <td className="py-4 pr-6 text-right font-mono">
                          {usd.format(row.monthly)}
                        </td>
                        <td className="py-4 text-right font-mono">
                          {row.monthly === pick.monthly
                            ? "Lowest"
                            : `+${usd.format(row.monthly - pick.monthly)}`}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="all-products"
      >
        <h2
          id="all-products"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          All six products, with the catalog&apos;s fit notes
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {PRICING_LABEL}. Best-for and trade-off lines are quoted from the
          pricing catalog records — the same text the calculator shows — so
          the reasoning here can be checked against the data.
        </p>
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {productKeys.map(({ key, pricingHref }) => {
            const product = catalog.products[key];
            const meta = getProductDisplayMeta(key);
            const affiliateKey = product.affiliateKey as AffiliateKey | null;
            return (
              <div key={key} className="flex flex-col border border-line p-5">
                <h3 className="font-serif text-lg">{product.name}</h3>
                <p className="mt-1 font-mono text-xs text-muted">
                  Billing model: {product.billingModel}
                </p>
                {meta.bestFor ? (
                  <p className="mt-3 text-sm leading-7 text-muted">
                    <span className="uppercase tracking-[0.1em] text-ink">
                      Best for:
                    </span>{" "}
                    {meta.bestFor}
                  </p>
                ) : null}
                {meta.tradeoffNote ? (
                  <p className="mt-2 text-sm leading-7 text-muted">
                    <span className="uppercase tracking-[0.1em] text-ink">
                      Trade-off:
                    </span>{" "}
                    {meta.tradeoffNote}
                  </p>
                ) : null}
                <div className="mt-auto flex flex-wrap items-center gap-4 border-t border-line pt-5">
                  {affiliateKey ? (
                    <VendorCta affiliateKey={affiliateKey} />
                  ) : (
                    <Link
                      href={pricingHref}
                      className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
                    >
                      Read the pricing breakdown →
                    </Link>
                  )}
                  {affiliateKey ? (
                    <Link
                      href={pricingHref}
                      className="text-xs font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
                    >
                      Pricing breakdown →
                    </Link>
                  ) : null}
                </div>
                {key === "zipchat" ? (
                  <p className="mt-2 text-xs leading-5 text-muted">
                    Zipchat is modeled from public pricing and presented as
                    data only; no partner link is active.
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="checklist"
      >
        <h2
          id="checklist"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Decision checklist
        </h2>
        <div className="mt-4 max-w-3xl space-y-4 text-sm leading-7 text-muted">
          <p>Work through these in order; each one can disqualify a pick the cost table liked:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Meter check: does the bill follow tickets, seats or AI replies —
              and which of those actually grows in your store? A meter that
              tracks your growth is a cost that scales with success; a meter
              that tracks headcount is not.
            </li>
            <li>
              Peak check: model your best month, not your average one, in the{" "}
              <Link
                href="/gorgias-cost-calculator"
                className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
              >
                cost calculator
              </Link>
              . Per-ticket overages and AI charges concentrate in peak weeks.
            </li>
            <li>
              Sidebar check: how many tickets a day need an order action —
              refund, edit, subscription change — inside the conversation?
              High counts are the one workflow argument for paying the
              baseline&apos;s premium.
            </li>
            <li>
              AI check: price the AI layer separately with the{" "}
              <Link
                href="/ai-support-roi-calculator"
                className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
              >
                AI support ROI calculator
              </Link>
              , using a resolution rate you have measured, before bundling it
              into a platform decision.
            </li>
            <li>
              Exit check: can you export conversations and macros, and what
              happens to the bill in a quiet month? Fixed seat plans keep
              charging; usage meters fall — and rise — with volume.
            </li>
          </ul>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq">
        <h2
          id="faq"
          className="font-serif text-2xl tracking-tight sm:text-3xl"
        >
          Shopify helpdesk FAQ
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
              Re-run every band on this page with your own ticket volume, AI
              rate and seats.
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
              The five alternatives modeled head-to-head, with the migration
              checklist for leaving the baseline.
            </p>
          </div>
          <div className="border border-line p-5">
            <Link
              href="/ai-support-roi-calculator"
              className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
            >
              AI support ROI calculator →
            </Link>
            <p className="mt-2 text-xs leading-6 text-muted">
              Whether an AI layer pays for itself at your volume and labor
              cost, with the formulas published.
            </p>
          </div>
        </div>
      </section>

      <p className="mt-14 border-t border-line pt-6 text-xs leading-6 text-muted">
        Method note: figures on this page are generated from the public
        pricing catalog (verified {catalog.verifiedAt}) by the same model as
        the calculator, at a {inputs.aiRate}% AI resolution rate on monthly
        billing. Rankings sort by modeled cost within each size band and are
        not vendor quotes or quality scores. Last verified:{" "}
        {catalog.verifiedAt} (catalog verification month).
      </p>
    </article>
  );
}
