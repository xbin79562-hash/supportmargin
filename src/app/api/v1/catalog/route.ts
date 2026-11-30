import catalogJson from "../../../../data/pricing-catalog.json" with { type: "json" };

/**
 * Read-only open data catalog.
 *
 * This is a public, CC-BY-4.0 dataset of modeled pricing structures. It is
 * intentionally a strict allow-list projection of the internal catalog:
 * affiliate keys and every partner/tracking URL are excluded by construction.
 * No route segment config is declared here, so the handler stays compatible
 * with `cacheComponents: true` in next.config.ts.
 */

type RawProduct = Record<string, unknown>;

const catalog = catalogJson as unknown as {
  schemaVersion: number;
  verifiedAt: string;
  currency: string;
  pricingLabel: string;
  monthsPerYear: number;
  defaults: RawProduct;
  products: Record<string, RawProduct>;
};

/**
 * Only public pricing facts and display metadata are exposed. `affiliateKey`
 * is deliberately absent; the catalog file itself holds no partner URLs, and
 * this module never imports src/config/affiliates.ts.
 */
const PUBLIC_PRODUCT_FIELDS = [
  "name",
  "billingModel",
  "pricingUrl",
  "notes",
  "aiCoverage",
  "bestFor",
  "tradeoffNote",
  "tiers",
  "seatPlans",
  "plans",
  "aiPacks",
  "replyTiers",
  "reusesPricingFrom",
  "ticketAllowance",
  "defaultRepliesPerResolution",
] as const;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const successHeaders = {
  ...corsHeaders,
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "public, max-age=3600, s-maxage=86400",
};

const optionsHeaders = {
  ...corsHeaders,
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const catalogMeta = {
  schemaVersion: catalog.schemaVersion,
  verifiedAt: catalog.verifiedAt,
  currency: catalog.currency,
  source: "SupportMargin",
  license: "CC-BY-4.0",
  attribution: "SupportMargin (https://supportmargin.com)",
  estimateEndpoint: "https://supportmargin.com/api/v1/estimate",
  catalogEndpoint: "https://supportmargin.com/api/v1/catalog",
  disclaimer: catalog.pricingLabel,
  productCount: Object.keys(catalog.products).length,
};

function buildPublicProducts() {
  return Object.entries(catalog.products).map(([id, raw]) => {
    const product: RawProduct = { id, verifiedAt: catalog.verifiedAt };
    for (const field of PUBLIC_PRODUCT_FIELDS) {
      const value = raw[field];
      if (value !== undefined) product[field] = value;
    }
    return product;
  });
}

export function GET() {
  const body = {
    meta: catalogMeta,
    pricingLabel: catalog.pricingLabel,
    monthsPerYear: catalog.monthsPerYear,
    defaults: catalog.defaults,
    products: buildPublicProducts(),
  };

  return new Response(JSON.stringify(body), {
    status: 200,
    headers: successHeaders,
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: optionsHeaders });
}
