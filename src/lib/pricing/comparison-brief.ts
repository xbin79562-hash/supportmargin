import {
  computeEffectiveCostPerTicket,
  computeScenario,
  formatCostPerTicket,
  isAiCoverage,
  normalizeInputs,
  type AiCoverage,
  type ModelAssumptions,
  type PricingCatalog,
  type ScenarioInputs,
} from "./engine.ts";

/**
 * Builds the plain-text "comparison brief" that the calculator copies to the
 * clipboard. Pure function, no DOM access, so it can be unit tested.
 * Every figure comes from the pricing engine; nothing is hard-coded here.
 */

export const CALCULATOR_SOURCE_URL =
  "https://supportmargin.com/gorgias-cost-calculator";

export const AI_COVERAGE_LABELS: Record<AiCoverage, string> = {
  "includes-ai": "Includes AI quota",
  "human-only": "Human seats only (AI extra)",
  "ai-only": "AI reply layer",
};

/** Shown next to human-only tools so buyers do not read the delta as like-for-like. */
export const NOT_LIKE_FOR_LIKE_NOTE =
  "Not like-for-like: excludes AI automation";

export type ComparisonBriefInput = {
  inputs: ScenarioInputs;
  assumptions: ModelAssumptions;
  catalog: PricingCatalog;
};

function money(value: number, currency: string, digits: 0 | 2) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function count(value: number) {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

function coverageLabel(value: unknown): string | null {
  return isAiCoverage(value) ? AI_COVERAGE_LABELS[value] : null;
}

function perTicket(monthlyCost: number, tickets: number): string {
  return `(${formatCostPerTicket(
    computeEffectiveCostPerTicket(monthlyCost, tickets),
  )}/ticket)`;
}

function productMeta(catalog: PricingCatalog, key: string) {
  return (catalog.products as Record<string, { aiCoverage?: unknown }>)[key];
}

export function buildComparisonBrief({
  inputs,
  assumptions,
  catalog,
}: ComparisonBriefInput): string {
  const normalized = normalizeInputs(inputs);
  const monthly = computeScenario(normalized, assumptions, "monthly");
  const annual = computeScenario(normalized, assumptions, "annual");
  const currency = catalog.currency;
  const lines: string[] = [];

  lines.push("SupportMargin — helpdesk cost comparison brief");
  lines.push("");
  lines.push("Scenario");
  lines.push(`- Tickets / month: ${count(normalized.tickets)}`);
  lines.push(`- AI resolution rate: ${normalized.aiRate}%`);
  lines.push(`- Seats: ${normalized.seats}`);
  lines.push(`- Billing cycle selected: ${normalized.billing}`);
  lines.push("");

  lines.push("Gorgias-style modeled baseline (ticket overage + AI resolution charges)");
  lines.push(
    `- Monthly plan: ${money(monthly.gorgias.monthly, currency, 0)} / mo — ${monthly.gorgias.tier.label} tier, ${count(monthly.gorgias.overageTickets)} overage tickets, ${count(monthly.aiResolutions)} AI resolutions ${perTicket(monthly.gorgias.monthly, normalized.tickets)}`,
  );
  lines.push(
    `- Annual plan: ${money(annual.gorgias.monthly, currency, 0)} / mo — ${annual.gorgias.tier.label} tier ${perTicket(annual.gorgias.monthly, normalized.tickets)}`,
  );
  lines.push("");

  lines.push("Alternatives (effective monthly cost)");
  for (const card of monthly.comparisons) {
    const annualCard = annual.comparisons.find((item) => item.key === card.key);
    const badge = coverageLabel(productMeta(catalog, card.key)?.aiCoverage);
    const note =
      productMeta(catalog, card.key)?.aiCoverage === "human-only"
        ? ` — ${NOT_LIKE_FOR_LIKE_NOTE}`
        : "";
    lines.push(
      `- ${card.label}: ${money(card.monthly, currency, 0)} / mo monthly plan · ${money(annualCard?.annual ?? 0, currency, 0)} / mo annual plan${badge ? ` [${badge}]` : ""}${note} ${perTicket(card.monthly, normalized.tickets)}`,
    );
  }
  lines.push("");

  lines.push("Notes");
  lines.push(
    `- Pricing verified: ${catalog.verifiedAt}. ${catalog.pricingLabel}.`,
  );
  lines.push(
    "- Illustrative modeled estimates from editable assumptions, not vendor quotes or savings promises.",
  );
  lines.push(`- Source: ${CALCULATOR_SOURCE_URL}`);

  return lines.join("\n");
}
