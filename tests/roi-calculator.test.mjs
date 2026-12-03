import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateRoiPlanCost,
  computeRoi,
  ROI_DEFAULT_HUMAN_COST_PER_TICKET,
  ROI_DEFAULT_SETUP_COST,
  ROI_DEFAULT_VENDOR,
} from "../src/lib/pricing/roi.ts";
import { getDefaultInputs } from "../src/lib/pricing/engine.ts";

const defaults = getDefaultInputs();

function roiInputs(overrides = {}) {
  return {
    tickets: defaults.tickets,
    aiRate: defaults.aiRate,
    humanCostPerTicket: ROI_DEFAULT_HUMAN_COST_PER_TICKET,
    setupCost: ROI_DEFAULT_SETUP_COST,
    vendor: ROI_DEFAULT_VENDOR,
    billing: defaults.billing,
    ...overrides,
  };
}

test("default Zipchat scenario: tier price from catalog, savings arithmetic", () => {
  const result = computeRoi(roiInputs());

  // 1,000 tickets at 40% = 400 resolutions; 400 x 2.5 replies = 1,000
  // replies, which lands on the Pro tier at $300 in the catalog.
  assert.equal(result.aiResolutions, 400);
  assert.equal(result.humanHandledTickets, 600);
  assert.equal(result.aiPlanCost, 300);
  assert.equal(result.baselineHumanCost, 5000);
  assert.equal(result.remainingHumanCost, 3000);
  assert.equal(result.avoidedHumanCost, 2000);
  assert.equal(result.netMonthlySaving, 1700);
  assert.equal(result.netAnnualSaving, 20400);
  assert.equal(result.breakEvenRatePercent, 6);
  assert.equal(result.paybackMonths, 0);
  assert.equal(result.effectiveAiCostPerResolution, 0.75);
});

test("per-unit AI options price from catalog records, not constants", () => {
  assert.equal(calculateRoiPlanCost("gorgias-ai", 400, "monthly").total, 400);
  assert.equal(calculateRoiPlanCost("gorgias-ai", 400, "annual").total, 360);
  // 400 resolutions = 4 Mira packs of 100 at $20.
  assert.equal(calculateRoiPlanCost("smartsupp-ai", 400, "monthly").total, 80);
  // 400 - 10 included = 390, ceil(390 / 50) = 8 packs at $49.50.
  assert.equal(calculateRoiPlanCost("text-ai", 400, "monthly").total, 396);
  // Included allowance alone costs nothing at or below 10 resolutions.
  assert.equal(calculateRoiPlanCost("text-ai", 10, "monthly").total, 0);
  assert.equal(calculateRoiPlanCost("smartsupp-ai", 0, "monthly").total, 0);
});

test("payback exists only when the plan saves money", () => {
  const withSetup = computeRoi(roiInputs({ setupCost: 1700 }));
  assert.equal(withSetup.paybackMonths, 1);

  // At $0.50 per ticket the avoided labor ($200) cannot cover the $300 tier.
  const underwater = computeRoi(roiInputs({ humanCostPerTicket: 0.5 }));
  assert.equal(underwater.netMonthlySaving, -100);
  assert.equal(underwater.paybackMonths, null);
  assert.equal(underwater.breakEvenRatePercent, 60);
});

test("zero human cost yields no break-even rate instead of NaN", () => {
  const result = computeRoi(roiInputs({ humanCostPerTicket: 0 }));
  assert.equal(result.breakEvenRatePercent, null);
  assert.equal(result.netMonthlySaving, -300);
});
