import {
  calculateAiResolutions,
  calculateZipchat,
  pricingCatalog,
} from "./engine.ts";

/**
 * AI support ROI model.
 *
 * Every vendor price below is read from the pricing catalog at call time;
 * this module contains formulas only, no price constants. The two editorial
 * defaults at the bottom of the input section (human cost per ticket and
 * one-time setup cost) are user-supplied economics, not vendor prices:
 * SupportMargin publishes no labor-cost benchmark, so the human-cost default
 * is a clearly labeled placeholder that the page tells readers to replace
 * with their own loaded cost per ticket.
 */

export type RoiVendorKey = "zipchat" | "gorgias-ai" | "smartsupp-ai" | "text-ai";

export type RoiBilling = "monthly" | "annual";

export type RoiInputs = {
  /** Monthly ticket volume. */
  tickets: number;
  /** Expected AI resolution rate, as a percentage (0–100). */
  aiRate: number;
  /** Loaded human cost per ticket in catalog currency (user-supplied). */
  humanCostPerTicket: number;
  /** One-time setup / migration cost in catalog currency (user-supplied). */
  setupCost: number;
  vendor: RoiVendorKey;
  billing: RoiBilling;
};

export type RoiVendorOption = {
  key: RoiVendorKey;
  label: string;
  /** What the modeled plan cost covers. */
  includes: string;
  /** What a reader must budget on top of the modeled plan cost. */
  excludes: string;
};

export type RoiPlanCost = {
  total: number;
  detail: string;
};

export type RoiResult = {
  aiResolutions: number;
  humanHandledTickets: number;
  /** tickets × humanCostPerTicket — cost of handling everything by hand. */
  baselineHumanCost: number;
  /** (tickets − aiResolutions) × humanCostPerTicket. */
  remainingHumanCost: number;
  /** aiResolutions × humanCostPerTicket — labor the AI layer takes over. */
  avoidedHumanCost: number;
  aiPlanCost: number;
  aiPlanDetail: string;
  /** avoidedHumanCost − aiPlanCost. Negative means the AI layer costs more than the labor it replaces at these inputs. */
  netMonthlySaving: number;
  /** netMonthlySaving × monthsPerYear. */
  netAnnualSaving: number;
  /**
   * Resolution rate at which avoided labor equals the plan cost:
   * aiPlanCost / (tickets × humanCostPerTicket) × 100. For step-priced
   * plans (Zipchat tiers) it is computed against the tier selected at the
   * entered rate, so treat it as the rate to clear at that tier, not a
   * smooth curve. Null when there is no billable human cost to offset.
   */
  breakEvenRatePercent: number | null;
  /**
   * setupCost / netMonthlySaving, in months. 0 when there is no setup cost
   * and the plan already saves money; null when the plan does not save
   * money at these inputs, so no payback period exists.
   */
  paybackMonths: number | null;
  /** aiPlanCost / aiResolutions; null when nothing is AI-resolved. */
  effectiveAiCostPerResolution: number | null;
};

const catalog = pricingCatalog;

function nonNegative(value: number, fallback: number) {
  return Number.isFinite(value) ? Math.max(0, value) : fallback;
}

export const ROI_VENDOR_OPTIONS: RoiVendorOption[] = [
  {
    key: "zipchat",
    label: catalog.products.zipchat.name,
    includes:
      "The full AI reply plan: a tier priced on modeled AI replies (AI resolutions × the catalog's replies-per-resolution assumption).",
    excludes: "Human agents and your helpdesk platform, which Zipchat does not replace.",
  },
  {
    key: "gorgias-ai",
    label: "Gorgias AI Agent meter",
    includes:
      "Only the per-resolution AI meter, priced with the catalog's editable AI fee assumption.",
    excludes: "The Gorgias helpdesk tier, ticket overages and seats — model those in the Gorgias cost calculator.",
  },
  {
    key: "smartsupp-ai",
    label: "Smartsupp Mira AI packs",
    includes:
      "Only the Mira AI pack add-on: packs of 100 AI chats from the catalog.",
    excludes: "The Smartsupp seat plan the packs attach to.",
  },
  {
    key: "text-ai",
    label: "Text AI resolution packs",
    includes:
      "Only the marginal AI resolution packs beyond the Essential plan's included allowance, at the catalog pack rate.",
    excludes: "Text (or HelpDesk) per-seat plan charges.",
  },
];

/** Plan cost for one AI option at a given AI-resolution volume. */
export function calculateRoiPlanCost(
  vendor: RoiVendorKey,
  aiResolutions: number,
  billing: RoiBilling,
): RoiPlanCost {
  const annual = billing === "annual";
  const resolutions = nonNegative(aiResolutions, 0);

  switch (vendor) {
    case "zipchat": {
      const result = calculateZipchat(
        resolutions,
        annual,
        catalog.defaults.assumptions.zipchatRepliesPerResolution,
      );
      return { total: result.total, detail: result.detail };
    }
    case "gorgias-ai": {
      const fee = annual
        ? catalog.defaults.assumptions.aiFeeAnnual
        : catalog.defaults.assumptions.aiFeeMonthly;
      return {
        total: resolutions * fee,
        detail: `${resolutions.toLocaleString("en-US")} AI resolutions × the catalog's editable AI fee assumption (${fee.toFixed(2)} per resolution, ${billing} billing)`,
      };
    }
    case "smartsupp-ai": {
      const packs = catalog.products.smartsupp.aiPacks;
      const packCount = Math.ceil(resolutions / packs.size);
      const rate = annual ? packs.annualRate : packs.monthlyRate;
      return {
        total: packCount * rate,
        detail: `${packCount} ${packs.label}${packCount === 1 ? "" : "s"} of ${packs.size} AI chats (seat plan not included)`,
      };
    }
    case "text-ai": {
      const product = catalog.products.text;
      const beyond = Math.max(
        0,
        resolutions - product.plans.essential.includedAiResolutions,
      );
      const packCount = Math.ceil(beyond / product.aiPacks.size);
      return {
        total: packCount * product.aiPacks.rate,
        detail: `${packCount} AI resolution pack${packCount === 1 ? "" : "s"} of ${product.aiPacks.size} beyond the ${product.plans.essential.label} plan's ${product.plans.essential.includedAiResolutions} included resolutions (seat charges not included)`,
      };
    }
  }
}

export function computeRoi(inputs: RoiInputs): RoiResult {
  const tickets = nonNegative(inputs.tickets, 0);
  const humanCost = nonNegative(inputs.humanCostPerTicket, 0);
  const setupCost = nonNegative(inputs.setupCost, 0);
  const aiResolutions = calculateAiResolutions(tickets, inputs.aiRate);
  const humanHandledTickets = tickets - aiResolutions;

  const baselineHumanCost = tickets * humanCost;
  const remainingHumanCost = humanHandledTickets * humanCost;
  const avoidedHumanCost = aiResolutions * humanCost;

  const plan = calculateRoiPlanCost(inputs.vendor, aiResolutions, inputs.billing);

  const netMonthlySaving = avoidedHumanCost - plan.total;
  const netAnnualSaving = netMonthlySaving * catalog.monthsPerYear;

  const breakEvenRatePercent =
    baselineHumanCost > 0
      ? Math.round((plan.total / baselineHumanCost) * 10000) / 100
      : null;

  const paybackMonths =
    netMonthlySaving > 0
      ? Math.round((setupCost / netMonthlySaving) * 10) / 10
      : null;

  const effectiveAiCostPerResolution =
    aiResolutions > 0
      ? Math.round((plan.total / aiResolutions) * 1000) / 1000
      : null;

  return {
    aiResolutions,
    humanHandledTickets,
    baselineHumanCost,
    remainingHumanCost,
    avoidedHumanCost,
    aiPlanCost: plan.total,
    aiPlanDetail: plan.detail,
    netMonthlySaving,
    netAnnualSaving,
    breakEvenRatePercent,
    paybackMonths,
    effectiveAiCostPerResolution,
  };
}

/**
 * Editorial placeholder for the loaded human cost per ticket, in catalog
 * currency. This is NOT a benchmark and no source is claimed for it: the
 * page labels it as a placeholder to replace with the reader's own payroll
 * figure. SupportMargin's catalog contains vendor prices only, so no
 * defensible labor default exists in the data.
 */
export const ROI_DEFAULT_HUMAN_COST_PER_TICKET = 5;

/** No setup cost is assumed unless the reader enters one. */
export const ROI_DEFAULT_SETUP_COST = 0;

/** Default AI option: the only standalone AI reply plan in the catalog. */
export const ROI_DEFAULT_VENDOR: RoiVendorKey = "zipchat";
