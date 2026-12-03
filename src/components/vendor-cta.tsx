import {
  AFFILIATE_FALLBACK_HREF,
  affiliateLinks,
  getAffiliateUrl,
  type AffiliateKey,
} from "@/config/affiliates";
import pricingCatalog from "@/data/pricing-catalog.json";
import {
  computeScenario,
  getDefaultAssumptions,
  getDefaultInputs,
} from "@/lib/pricing/engine";

/**
 * Shared vendor call-to-action.
 *
 * The label is benefit copy assembled at render time from the pricing
 * catalog and the pricing engine — never from hard-coded figures:
 * - seat-plan vendors (LiveChat, Text, HelpDesk) quote the cheapest
 *   published per-seat rate in the catalog, plus "AI included" when the
 *   catalog record says AI is bundled;
 * - other modeled vendors quote a modeled monthly total (the caller's
 *   scenario figure when supplied, otherwise the catalog default
 *   scenario, phrased as "from …");
 * - vendors without a catalog product (ChatBot) get a plain label;
 * - a vendor with no active partner link (Zipchat) renders a disabled
 *   "modeled data only" state and is never linked.
 */

type ProductRecord = {
  affiliateKey?: string | null;
  aiCoverage?: string;
  reusesPricingFrom?: string;
  plans?: Record<string, { monthlySeatRate?: number }>;
};

const products = (
  pricingCatalog as unknown as { products: Record<string, ProductRecord> }
).products;

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: pricingCatalog.currency,
  maximumFractionDigits: 0,
});

function productFor(affiliateKey: AffiliateKey): ProductRecord | undefined {
  return Object.values(products).find(
    (product) => product.affiliateKey === affiliateKey,
  );
}

function seatRateFor(product: ProductRecord): number | null {
  const plans =
    product.plans ??
    (product.reusesPricingFrom
      ? products[product.reusesPricingFrom]?.plans
      : undefined);
  if (!plans) return null;
  const rates = Object.values(plans)
    .map((plan) => plan.monthlySeatRate)
    .filter((rate): rate is number => typeof rate === "number");
  return rates.length ? Math.min(...rates) : null;
}

function defaultScenarioMonthly(affiliateKey: AffiliateKey): number | null {
  const scenario = computeScenario(
    getDefaultInputs(),
    getDefaultAssumptions(),
    "monthly",
  );
  const card = scenario.comparisons.find((entry) => entry.key === affiliateKey);
  return card ? card.monthly : null;
}

export function vendorCtaLabel(
  affiliateKey: AffiliateKey,
  modeledMonthly?: number,
): string {
  const label = affiliateLinks[affiliateKey].label;
  const product = productFor(affiliateKey);
  if (!product) return `See ${label} live pricing`;

  const seatRate = seatRateFor(product);
  if (seatRate !== null) {
    const ai = product.aiCoverage === "includes-ai" ? ", AI included" : "";
    return `See ${label} live pricing — ${money.format(seatRate)}/seat${ai}`;
  }

  if (modeledMonthly !== undefined) {
    return `Check ${label} plans — ${money.format(modeledMonthly)}/mo modeled`;
  }

  const fallback = defaultScenarioMonthly(affiliateKey);
  if (fallback !== null) {
    return `Check ${label} plans — from ${money.format(fallback)}/mo modeled`;
  }

  return `See ${label} live pricing`;
}

export default function VendorCta({
  affiliateKey,
  subId,
  modeledMonthly,
  className = "",
}: {
  affiliateKey: AffiliateKey;
  subId: string;
  modeledMonthly?: number;
  className?: string;
}) {
  const href = getAffiliateUrl(affiliateKey, subId);
  const pending =
    !affiliateLinks[affiliateKey].href.trim() ||
    href === AFFILIATE_FALLBACK_HREF;

  if (pending) {
    return (
      <button
        type="button"
        disabled
        className={`btn-vendor-disabled ${className}`}
      >
        Modeled data only — no partner link yet
      </button>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener"
      className={`btn-vendor ${className}`}
    >
      {vendorCtaLabel(affiliateKey, modeledMonthly)}
      <span aria-hidden="true">→</span>
    </a>
  );
}
