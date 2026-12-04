import type { Metadata } from "next";
import Link from "next/link";
import { affiliateLinks, type AffiliateKey } from "@/config/affiliates";
import JsonLd from "@/components/json-ld";
import VendorCta from "@/components/vendor-cta";
import { getAllPosts } from "@/lib/blog";
import pricingCatalog from "@/data/pricing-catalog.json";
import {
  computeScenario,
  getDefaultAssumptions,
  getDefaultInputs,
  type PricingCatalog,
} from "@/lib/pricing/engine";

const catalog = pricingCatalog as unknown as PricingCatalog;
const heroMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});
const heroCount = new Intl.NumberFormat("en-US");

function money(value: number) {
  return heroMoney.format(value);
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "2026-11" → "Nov 2026", derived from the catalog verification month. */
function verifiedLabel(value: string) {
  const [year, month] = value.split("-");
  const name = MONTH_NAMES[Number(month) - 1];
  return name ? `${name} ${year}` : value;
}

export const metadata: Metadata = {
  title: "Independent e-commerce support research",
  description:
    "SupportMargin documents e-commerce support costs, ticket and AI pricing mechanics, and lean helpdesk alternatives.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    title: "SupportMargin — Independent e-commerce support research",
    description:
      "E-commerce support costs, examined in the open with modeled benchmarks and lean helpdesk notes.",
    siteName: "SupportMargin",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "SupportMargin — Independent e-commerce support research",
    description: "E-commerce support costs, examined in the open.",
  },
};

const pageSections = [
  { id: "scope", number: "01", label: "Scope" },
  { id: "directory", number: "02", label: "Tool directory" },
  { id: "framework", number: "03", label: "Framework" },
  { id: "method", number: "04", label: "Method" },
  { id: "about", number: "05", label: "About" },
];

const scopeNotes = [
  {
    title: "Channel structure",
    body: "Which support channels appear in public vendor documentation and how they are described.",
  },
  {
    title: "Tooling and seats",
    body: "How products are packaged, and which packaging terms are used for comparison.",
  },
  {
    title: "Cost categories",
    body: "The categories used to group support spend, recorded without estimates or totals.",
  },
  {
    title: "Reporting practices",
    body: "Which metrics vendors say they report, and how those descriptions are worded.",
  },
];

const frameworkRows = [
  {
    area: "Channel coverage",
    detail: "Channels listed in public documentation, recorded without estimates.",
    status: "Definition only",
  },
  {
    area: "Support workflow",
    detail: "Ticket routing and escalation descriptions as published by vendors.",
    status: "Definition only",
  },
  {
    area: "Automation",
    detail: "Chatbot and macro capabilities described in vendor materials.",
    status: "Definition only",
  },
  {
    area: "Cost categories",
    detail: "Pricing dimensions used for comparison, listed without figures.",
    status: "Definition only",
  },
];

const directory: {
  key: AffiliateKey;
  category: string;
  note: string;
  tag?: string;
}[] = [
  {
    key: "livechat",
    category: "Live chat",
    note: "Vendor page and product information.",
  },
  {
    key: "chatbot",
    category: "Automated messaging",
    note: "Vendor page and product information.",
    tag: "Directory only — not in calculator",
  },
  {
    key: "helpdesk",
    category: "Helpdesk",
    note: "Vendor page and product information.",
  },
  {
    key: "text",
    category: "Messaging",
    note: "Vendor page and product information.",
  },
  {
    key: "smartsupp",
    category: "Live chat",
    note: "Vendor page and product information.",
  },
  {
    key: "zipchat",
    category: "AI assistant",
    note: "Modeled in the calculator; no partner link is active yet.",
  },
];

function SectionHeading({
  number,
  id,
  title,
}: {
  number: string;
  id: string;
  title: string;
}) {
  return (
    <div className="flex items-baseline gap-4 border-b border-line pb-4">
      <span className="font-mono text-xs text-muted">{number}</span>
      <h2
        id={id}
        className="scroll-mt-8 font-serif text-2xl tracking-tight sm:text-3xl"
      >
        {title}
      </h2>
    </div>
  );
}

export default function Home() {
  const firstPost = getAllPosts()[0];

  // Default-scenario snapshot, computed at render time from the pricing engine.
  // No price is hard-coded on this page.
  const snapshotInputs = getDefaultInputs();
  const snapshot = computeScenario(
    snapshotInputs,
    getDefaultAssumptions(),
    snapshotInputs.billing,
  );
  const alternativeMonthly = snapshot.comparisons.map((card) => card.monthly);
  const alternativeMin = Math.min(...alternativeMonthly);
  const alternativeMax = Math.max(...alternativeMonthly);

  // Tool directory as structured data. Vendor names come from the affiliate
  // registry and pricing-page URLs from the pricing catalog, so the schema
  // cannot drift from what the page renders. The Organization schema itself
  // is emitted once by the root layout.
  const pricingUrlByKey = new Map<string, string>();
  for (const product of Object.values(catalog.products)) {
    if (product.affiliateKey && product.pricingUrl) {
      pricingUrlByKey.set(product.affiliateKey, product.pricingUrl);
    }
  }
  const directorySchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": "https://supportmargin.com/#tool-directory",
    name: "SupportMargin tool directory",
    itemListElement: directory.map((entry, index) => {
      const pricingUrl = pricingUrlByKey.get(entry.key);
      return {
        "@type": "ListItem",
        position: index + 1,
        name: affiliateLinks[entry.key].label,
        ...(pricingUrl ? { item: pricingUrl } : {}),
      };
    }),
  };

  return (
    <>
      <JsonLd data={directorySchema} />
      <section className="hero-band border-b border-line py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
              Independent cost research
            </p>
            <h1 className="mt-6 max-w-3xl font-serif text-4xl leading-[1.08] tracking-tight sm:text-6xl">
              Your Gorgias bill, modeled:{" "}
              <span className="tnum whitespace-nowrap text-accent">
                {money(snapshot.gorgias.monthly)}/mo
              </span>
              . Five alternatives model at{" "}
              <span className="tnum whitespace-nowrap text-accent">
                {money(alternativeMin)}–{money(alternativeMax)}
              </span>
              .
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-muted">
              Same tickets, same AI rate, same seats — every figure traced to
              public vendor pricing, verified {verifiedLabel(catalog.verifiedAt)}.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/gorgias-cost-calculator" className="btn-primary">
                Run your numbers →
              </Link>
              <Link href="/gorgias-alternatives" className="btn-secondary">
                See the 5 alternatives
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs uppercase tracking-[0.14em] text-muted">
              <span>Tool-stack notes</span>
              <span aria-hidden="true">·</span>
              <span>Helpdesk benchmarks</span>
              <span aria-hidden="true">·</span>
              <span>Method in the open</span>
            </div>
          </div>

          <aside className="lg:sticky lg:top-8 lg:self-start">
            <div className="card bg-highlight/40 p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">
                Default scenario snapshot
              </p>
              <p className="mt-2 font-mono text-xs text-muted">
                {heroCount.format(snapshotInputs.tickets)} tickets ·{" "}
                {snapshotInputs.aiRate}% AI · {snapshotInputs.seats} seats ·{" "}
                {snapshotInputs.billing}
              </p>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
                  <dt className="text-muted">Gorgias modeled baseline</dt>
                  <dd className="tnum font-serif text-2xl">
                    {money(snapshot.gorgias.monthly)}
                    <span className="ml-1 font-sans text-xs text-muted">/mo</span>
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
                  <dt className="text-muted">Seat / usage alternatives</dt>
                  <dd className="font-mono">
                    {money(alternativeMin)}–{money(alternativeMax)}
                    <span className="ml-1 text-xs text-muted">/mo</span>
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-5 text-muted">
                Illustrative modeled estimates from public pricing, not vendor
                quotes. Verify live pricing on vendor sites.
              </p>
            </div>

            <div className="mt-8">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">
                On this page
              </p>
              <nav aria-label="Sections" className="mt-4 flex flex-col gap-2.5">
                {pageSections.map((section) => (
                  <Link
                    key={section.id}
                    href={`#${section.id}`}
                    className="text-sm text-muted hover:text-accent"
                  >
                    <span className="mr-2 font-mono text-xs">{section.number}</span>
                    {section.label}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="mt-8 border-t border-line pt-5 text-xs leading-5 text-muted">
              <p>
                Corrections and source tips are welcome through the{" "}
                <Link href="/contact" className="underline underline-offset-4">
                  contact page
                </Link>
                .
              </p>
            </div>
            <div className="mt-6 border-t border-line pt-5">
              <Link
                href="/blog"
                className="text-sm font-medium text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
              >
                Read the research blog →
              </Link>
              {firstPost ? (
                <Link
                  href={`/blog/${firstPost.slug}`}
                  className="mt-2 block text-xs leading-5 text-muted underline decoration-line underline-offset-4 hover:text-ink"
                >
                  {firstPost.title}
                </Link>
              ) : null}
            </div>
          </aside>
        </div>
      </section>

      <section id="scope" className="scroll-mt-8 py-16 sm:py-20">
        <SectionHeading number="01" id="scope-heading" title="Scope" />
        <div className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {scopeNotes.map((note) => (
            <div key={note.title} className="border-t border-line pt-5">
              <h3 className="font-serif text-lg">{note.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{note.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="directory" className="scroll-mt-8 py-16 sm:py-20">
        <SectionHeading number="02" id="directory-heading" title="Tool directory" />
        <p className="mt-6 max-w-2xl text-sm leading-7 text-muted">
          These entries collect public vendor pages for reference. Some links
          are affiliate links; a commission, if earned, costs you nothing and
          does not change how tools are modeled. See the{" "}
          <Link
            href="/affiliate-disclosure"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            affiliate disclosure
          </Link>
          .
        </p>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {directory.map((entry, index) => (
            <article
              key={entry.key}
              className="grid gap-2 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:items-baseline sm:gap-4"
            >
              <span className="font-mono text-xs text-muted">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="font-serif text-lg">
                  {affiliateLinks[entry.key].label}
                  {entry.tag ? (
                    <span className="ml-3 inline-flex items-center border border-line px-2 py-0.5 align-middle font-sans text-[11px] uppercase tracking-[0.1em] text-muted">
                      {entry.tag}
                    </span>
                  ) : null}
                </h3>
                <p className="mt-1 text-sm leading-6 text-muted">
                  {entry.category} — {entry.note}
                </p>
              </div>
              <VendorCta affiliateKey={entry.key} subId="home_directory" />
            </article>
          ))}
        </div>
        <p className="mt-5 text-xs leading-5 text-muted">
          An entry without an active partner link is shown as modeled data
          only and is not linked.
        </p>
      </section>

      <section id="framework" className="scroll-mt-8 py-16 sm:py-20">
        <SectionHeading number="03" id="framework-heading" title="Framework" />
        <p className="mt-6 max-w-2xl text-sm leading-7 text-muted">
          The framework defines the dimensions a comparison records. Each entry
          below states what is captured and its current scope. Worked figures
          are published in the calculator and the research blog.
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="data-table w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-6 font-medium">Area</th>
                <th className="py-3 pr-6 font-medium">What is recorded</th>
                <th className="py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {frameworkRows.map((row) => (
                <tr key={row.area} className="border-b border-line align-top">
                  <td className="py-4 pr-6 font-medium">{row.area}</td>
                  <td className="py-4 pr-6 leading-6 text-muted">{row.detail}</td>
                  <td className="py-4 text-xs uppercase tracking-[0.1em] text-muted">
                    {row.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-sm text-muted">
          Want to test the assumptions? Open the{" "}
          <Link
            href="/gorgias-cost-calculator"
            className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            Gorgias cost calculator
          </Link>
          .
        </p>
      </section>

      <section id="method" className="scroll-mt-8 py-16 sm:py-20">
        <SectionHeading number="04" id="method-heading" title="Method and notes" />
        <div className="mt-10 grid gap-10 sm:grid-cols-2">
          <div>
            <h3 className="font-serif text-xl">Sources and review</h3>
            <p className="mt-3 text-sm leading-7 text-muted">
              Figures come from public vendor pricing pages collected in the{" "}
              <Link
                href="/api/v1/catalog"
                className="underline decoration-line underline-offset-4 hover:text-accent"
              >
                open pricing catalog
              </Link>
              , with a verification date shown on every page. Each model states
              its assumptions so readers can change them. Affiliate
              relationships never affect which figures are published.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-xl">Corrections</h3>
            <p className="mt-3 text-sm leading-7 text-muted">
              Send corrections or source tips through the{" "}
              <Link href="/contact" className="underline underline-offset-4">
                contact page
              </Link>
              . Verified changes are applied to the affected page and reflected
              in its figures and verification date.
            </p>
          </div>
        </div>
        <p className="mt-12 border-t border-line pt-6 text-xs leading-6 text-muted">
          Figures on this page are illustrative modeled estimates from the{" "}
          <Link
            href="/gorgias-cost-calculator"
            className="underline decoration-line underline-offset-4 hover:text-accent"
          >
            calculator
          </Link>
          , based on public vendor pricing. Verify live pricing before any
          decision.
        </p>
      </section>

      <section id="about" className="scroll-mt-8 py-16 sm:py-20">
        <SectionHeading number="05" id="about-heading" title="About" />
        <div className="mt-10 max-w-2xl">
          <p className="font-serif text-xl">Isaias</p>
          <p className="mt-1 text-xs uppercase tracking-[0.14em] text-muted">
            Founder &amp; Editor, SupportMargin
          </p>
          <p className="mt-4 text-sm leading-7 text-muted">
            Isaias runs SupportMargin as an independent research project that
            models what customer-support tools really cost for Shopify and DTC
            teams, working only from vendors&apos; published pricing — no
            sponsored placements, no pay-to-rank.
          </p>
        </div>
      </section>
    </>
  );
}
