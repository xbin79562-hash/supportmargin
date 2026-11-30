import assert from "node:assert/strict";
import test from "node:test";

import {
  computeEffectiveCostPerTicket,
  computeScenario,
  computeVariableUsageShare,
  formatCostPerTicket,
  formatVariableUsageShare,
  getDefaultAssumptions,
  getDefaultInputs,
  getEligibleGorgiasTiers,
  getProductDisplayMeta,
  isAiCoverage,
  normalizeInputs,
  pricingCatalog,
} from "../src/lib/pricing/engine.ts";
import {
  AI_COVERAGE_LABELS,
  buildComparisonBrief,
  CALCULATOR_SOURCE_URL,
  NOT_LIKE_FOR_LIKE_NOTE,
} from "../src/lib/pricing/comparison-brief.ts";

function comparisonMap(result) {
  return Object.fromEntries(
    result.comparisons.map((comparison) => [comparison.key, comparison]),
  );
}

test("default monthly scenario matches the pre-refactor calculator output", () => {
  const result = computeScenario(
    getDefaultInputs(),
    getDefaultAssumptions(),
    "monthly",
  );
  const comparisons = comparisonMap(result);

  assert.equal(result.aiResolutions, 400);
  assert.equal(result.humanTickets, 600);
  assert.equal(result.gorgias.monthly, 740);
  assert.equal(result.gorgias.tier.id, "basic");
  assert.equal(result.gorgias.autoSelected, true);

  assert.equal(comparisons.smartsupp.monthly, 115);
  assert.equal(comparisons.text.monthly, 396);
  assert.equal(comparisons.helpdesk.monthly, 396);
  assert.equal(comparisons.livechat.monthly, 118);
  assert.equal(comparisons.zipchat.monthly, 300);
});

test("annual billing uses distinct annual per-month rates", () => {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();
  const monthly = computeScenario(inputs, assumptions, "monthly");
  const annual = computeScenario(inputs, assumptions, "annual");
  const monthlyComparisons = comparisonMap(monthly);
  const annualComparisons = comparisonMap(annual);

  assert.equal(monthly.gorgias.monthly, 740);
  assert.equal(annual.gorgias.monthly, 660);
  assert.equal(annual.gorgias.tier.id, "pro");

  assert.equal(monthlyComparisons.smartsupp.monthly, 115);
  assert.equal(annualComparisons.smartsupp.monthly, 89);
  assert.equal(monthlyComparisons.text.monthly, 396);
  assert.equal(annualComparisons.text.monthly, 356);
  assert.equal(monthlyComparisons.helpdesk.monthly, 396);
  assert.equal(annualComparisons.helpdesk.monthly, 356);
  assert.equal(monthlyComparisons.livechat.monthly, 118);
  assert.equal(annualComparisons.livechat.monthly, 98);
  assert.equal(monthlyComparisons.zipchat.monthly, 300);
  assert.equal(annualComparisons.zipchat.monthly, 240);
});

test("Gorgias auto tier selection preserves the original eligible-tier rules", () => {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();

  const monthly = computeScenario(inputs, assumptions, "monthly");
  assert.equal(monthly.gorgias.tier.id, "basic");
  assert.equal(monthly.gorgias.autoSelected, true);

  const annual = computeScenario(inputs, assumptions, "annual");
  assert.equal(annual.gorgias.tier.id, "pro");
  assert.equal(annual.gorgias.autoSelected, true);
});

test("Gorgias Starter is allowed at 3 seats monthly but excluded at 4 seats or annual billing", () => {
  const assumptions = {
    ...getDefaultAssumptions(),
    gorgiasTier: "starter",
  };

  const starterMonthly = computeScenario(
    { ...getDefaultInputs(), tickets: 100, seats: 3 },
    assumptions,
    "monthly",
  );
  assert.equal(starterMonthly.gorgias.tier.id, "starter");
  assert.equal(starterMonthly.gorgias.autoSelected, false);
  assert.equal(starterMonthly.gorgias.monthly, 70);

  const fourSeatsMonthly = computeScenario(
    { ...getDefaultInputs(), tickets: 100, seats: 4 },
    assumptions,
    "monthly",
  );
  assert.equal(fourSeatsMonthly.gorgias.tier.id, "basic");
  assert.equal(fourSeatsMonthly.gorgias.autoSelected, true);

  const starterAnnual = computeScenario(
    { ...getDefaultInputs(), tickets: 100, seats: 3 },
    assumptions,
    "annual",
  );
  assert.equal(starterAnnual.gorgias.tier.id, "basic");
  assert.equal(starterAnnual.gorgias.autoSelected, true);
  assert.equal(starterAnnual.gorgias.monthly, 86);

  assert.deepEqual(
    getEligibleGorgiasTiers(3, false).map((tier) => tier.id),
    ["starter", "basic", "pro", "advanced"],
  );
  assert.deepEqual(
    getEligibleGorgiasTiers(3, true).map((tier) => tier.id),
    ["basic", "pro", "advanced"],
  );
  assert.deepEqual(
    getEligibleGorgiasTiers(4, false).map((tier) => tier.id),
    ["basic", "pro", "advanced"],
  );
});

test("extreme boundary values stay finite and normalized", () => {
  const inputs = getDefaultInputs();
  const assumptions = getDefaultAssumptions();

  const zeroTickets = computeScenario(
    { ...inputs, tickets: 0 },
    assumptions,
    "monthly",
  );
  assert.equal(zeroTickets.aiResolutions, 0);
  assert.equal(zeroTickets.gorgias.monthly, 10);
  assert.ok(Number.isFinite(zeroTickets.gorgias.monthly));

  const zeroAi = computeScenario({ ...inputs, aiRate: 0 }, assumptions, "monthly");
  assert.equal(zeroAi.aiResolutions, 0);
  assert.equal(zeroAi.gorgias.monthly, 340);

  const fullAi = computeScenario(
    { ...inputs, aiRate: 100 },
    assumptions,
    "monthly",
  );
  assert.equal(fullAi.aiResolutions, 1000);
  assert.equal(fullAi.gorgias.monthly, 1340);
  assert.equal(comparisonMap(fullAi).zipchat.monthly, 300);

  const twentySeats = computeScenario(
    { ...inputs, seats: 20 },
    assumptions,
    "monthly",
  );
  assert.equal(twentySeats.gorgias.tier.id, "basic");
  assert.equal(comparisonMap(twentySeats).smartsupp.monthly, 707);
  assert.equal(comparisonMap(twentySeats).livechat.monthly, 1180);

  const hugeVolume = computeScenario(
    { ...inputs, tickets: 1_000_000 },
    assumptions,
    "monthly",
  );
  assert.equal(hugeVolume.gorgias.tier.id, "advanced");
  assert.equal(hugeVolume.gorgias.monthly, 759100);
  assert.ok(Number.isFinite(hugeVolume.gorgias.monthly));

  assert.deepEqual(
    normalizeInputs({
      tickets: -10,
      aiRate: 150,
      seats: -5,
      billing: "weekly",
    }),
    { tickets: 0, aiRate: 100, seats: 1, billing: "monthly" },
  );
});

const EXPECTED_AI_COVERAGE = {
  gorgias: "includes-ai",
  smartsupp: "includes-ai",
  text: "includes-ai",
  helpdesk: "includes-ai",
  livechat: "human-only",
  zipchat: "ai-only",
};

function wordCount(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

test("all 6 products carry display metadata with the expected AI coverage", () => {
  const products = pricingCatalog.products;
  assert.deepEqual(Object.keys(products).sort(), Object.keys(EXPECTED_AI_COVERAGE).sort());

  for (const [key, coverage] of Object.entries(EXPECTED_AI_COVERAGE)) {
    const product = products[key];
    assert.equal(product.aiCoverage, coverage, `${key}.aiCoverage`);
    assert.ok(isAiCoverage(product.aiCoverage), `${key}.aiCoverage must be a known value`);
    assert.ok(AI_COVERAGE_LABELS[product.aiCoverage], `${key} badge label must exist`);

    // bestFor: 12-18 words, tradeoffNote: 14-22 words (single sentence each).
    const bestForWords = wordCount(product.bestFor);
    assert.ok(
      bestForWords >= 12 && bestForWords <= 18,
      `${key}.bestFor has ${bestForWords} words (expected 12-18)`,
    );
    const tradeoffWords = wordCount(product.tradeoffNote);
    assert.ok(
      tradeoffWords >= 14 && tradeoffWords <= 22,
      `${key}.tradeoffNote has ${tradeoffWords} words (expected 14-22)`,
    );
  }

  assert.equal(products.livechat.aiCoverage, "human-only");
  assert.match(products.livechat.tradeoffNote, /AI automation is not bundled/i);
  assert.match(products.livechat.tradeoffNote, /capacity/i);
});

test("display metadata never leaks into calculator or API output", () => {
  const result = computeScenario(getDefaultInputs(), getDefaultAssumptions(), "monthly");
  for (const card of result.comparisons) {
    assert.equal(card.aiCoverage, undefined);
    assert.equal(card.bestFor, undefined);
    assert.equal(card.tradeoffNote, undefined);
    assert.deepEqual(Object.keys(card).sort(), [
      "annual",
      "category",
      "detail",
      "key",
      "label",
      "monthly",
    ]);
  }
  assert.deepEqual(Object.keys(result).sort(), [
    "aiResolutions",
    "annual",
    "comparisons",
    "gorgias",
    "humanTickets",
  ]);

  const livechatMeta = getProductDisplayMeta("livechat");
  assert.equal(livechatMeta.aiCoverage, "human-only");
  assert.equal(livechatMeta.bestFor, pricingCatalog.products.livechat.bestFor);
  assert.equal(livechatMeta.tradeoffNote, pricingCatalog.products.livechat.tradeoffNote);
});

test("comparison brief contains inputs, all vendors, coverage notes and sourcing", () => {
  const brief = buildComparisonBrief({
    inputs: getDefaultInputs(),
    assumptions: getDefaultAssumptions(),
    catalog: pricingCatalog,
  });

  assert.match(brief, /Tickets \/ month: 1,000/);
  assert.match(brief, /AI resolution rate: 40%/);
  assert.match(brief, /Seats: 2/);
  assert.match(brief, /Billing cycle selected: monthly/);
  assert.match(brief, /Monthly plan: \$740 \/ mo . Basic tier/);
  assert.match(brief, /Annual plan: \$660 \/ mo . Pro tier/);

  for (const [key, coverage] of Object.entries(EXPECTED_AI_COVERAGE)) {
    if (key === "gorgias") continue;
    const line = brief.split("\n").find((row) => row.startsWith(`- `) && row.includes(`[${AI_COVERAGE_LABELS[coverage]}]`) && row.toLowerCase().includes(key === "zipchat" ? "zipchat" : key));
    assert.ok(line, `brief is missing the ${key} line`);
    assert.ok(line.includes("/ mo monthly plan") && line.includes("/ mo annual plan"));
  }

  const livechatLine = brief.split("\n").find((row) => row.startsWith("- LiveChat"));
  assert.ok(livechatLine.includes(NOT_LIKE_FOR_LIKE_NOTE));
  assert.equal(
    brief.split(NOT_LIKE_FOR_LIKE_NOTE).length - 1,
    1,
    "only the human-only tool carries the not-like-for-like note",
  );

  assert.ok(brief.includes(`Pricing verified: ${pricingCatalog.verifiedAt}`));
  assert.ok(brief.includes(pricingCatalog.pricingLabel));
  assert.match(brief, /Illustrative modeled estimates/);
  assert.ok(brief.includes(CALCULATOR_SOURCE_URL));
  assert.doesNotMatch(brief, /guaranteed savings/i);
});

test("unit economics: default Gorgias is $0.74/ticket with 91.9% variable usage", () => {
  const inputs = getDefaultInputs();
  const result = computeScenario(inputs, getDefaultAssumptions(), "monthly");

  assert.equal(result.gorgias.monthly, 740);
  assert.equal(result.gorgias.ticketOverage, 280);
  assert.equal(result.gorgias.aiCharges, 400);

  const perTicket = computeEffectiveCostPerTicket(
    result.gorgias.monthly,
    inputs.tickets,
  );
  assert.equal(perTicket, 0.74);
  assert.equal(formatCostPerTicket(perTicket), "$0.74");

  const share = computeVariableUsageShare(result.gorgias);
  assert.equal(share, 0.919);
  assert.equal(formatVariableUsageShare(share), "91.9%");
});

test("unit economics: zero/invalid tickets return null, never NaN or Infinity", () => {
  assert.equal(computeEffectiveCostPerTicket(740, 0), null);
  assert.equal(computeEffectiveCostPerTicket(740, -10), null);
  assert.equal(computeEffectiveCostPerTicket(Number.NaN, 1000), null);
  assert.equal(
    computeEffectiveCostPerTicket(740, Number.POSITIVE_INFINITY),
    null,
  );
  assert.equal(formatCostPerTicket(null), "—");

  const zero = computeScenario(
    { ...getDefaultInputs(), tickets: 0 },
    getDefaultAssumptions(),
    "monthly",
  );
  const zeroPerTicket = computeEffectiveCostPerTicket(zero.gorgias.monthly, 0);
  assert.equal(zeroPerTicket, null);
  assert.equal(formatCostPerTicket(zeroPerTicket), "—");
  assert.equal(Number.isNaN(zeroPerTicket), false);

  // A zero bill cannot produce a share.
  assert.equal(computeVariableUsageShare({ ...zero.gorgias, monthly: 0 }), null);
  assert.equal(formatVariableUsageShare(null), "—");
});

test("unit economics: 3-decimal precision preserves $0.115 for Smartsupp", () => {
  const result = computeScenario(
    getDefaultInputs(),
    getDefaultAssumptions(),
    "monthly",
  );
  const smartsupp = result.comparisons.find((card) => card.key === "smartsupp");
  assert.equal(smartsupp.monthly, 115);
  const perTicket = computeEffectiveCostPerTicket(smartsupp.monthly, 1000);
  assert.equal(perTicket, 0.115);
  assert.equal(formatCostPerTicket(perTicket), "$0.115");
});

test("unit economics helpers are independent of computeScenario output shape", () => {
  // The existing strict shape assertions must still hold.
  const result = computeScenario(
    getDefaultInputs(),
    getDefaultAssumptions(),
    "monthly",
  );
  assert.deepEqual(Object.keys(result).sort(), [
    "aiResolutions",
    "annual",
    "comparisons",
    "gorgias",
    "humanTickets",
  ]);
  assert.equal(result.gorgias.costPerTicket, undefined);
  assert.equal(result.gorgias.variableUsageShare, undefined);
});

test("comparison brief appends per-ticket cost to the baseline and all vendors", () => {
  const brief = buildComparisonBrief({
    inputs: getDefaultInputs(),
    assumptions: getDefaultAssumptions(),
    catalog: pricingCatalog,
  });

  assert.match(brief, /\$0\.74\/ticket/);
  assert.match(brief, /\$0\.66\/ticket/);
  assert.match(brief, /\$0\.115\/ticket/);
  assert.match(brief, /\$0\.118\/ticket/);
  assert.match(brief, /\$0\.3\/ticket|\$0\.30\/ticket/);

  const zeroBrief = buildComparisonBrief({
    inputs: { ...getDefaultInputs(), tickets: 0 },
    assumptions: getDefaultAssumptions(),
    catalog: pricingCatalog,
  });
  assert.ok(zeroBrief.includes("—/ticket"));
  assert.equal(zeroBrief.includes("NaN"), false);
  assert.equal(zeroBrief.includes("Infinity"), false);
});
