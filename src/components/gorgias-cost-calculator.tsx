"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import pricingCatalog from "@/data/pricing-catalog.json";
import VendorCta from "@/components/vendor-cta";
import {
  AI_COVERAGE_LABELS,
  buildComparisonBrief,
  NOT_LIKE_FOR_LIKE_NOTE,
} from "@/lib/pricing/comparison-brief";
import {
  type AiCoverage,
  clamp,
  computeEffectiveCostPerTicket,
  computeScenario,
  computeVariableUsageShare,
  formatCostPerTicket,
  formatVariableUsageShare,
  getDefaultAssumptions,
  getDefaultInputs,
  getGorgiasTiers,
  getProductDisplayMeta,
  isAiCoverage,
  type GorgiasTierId,
  type ModelAssumptions,
  type PricingCatalog,
  type ProductDisplayMeta,
  type ScenarioInputs,
} from "@/lib/pricing/engine";

const CALCULATOR_SUB_ID = "gorgias_calc";
const PRICING_ALERT_MAILTO =
  "mailto:editor@supportmargin.com?subject=SupportMargin%20pricing%20alert%20request";
const catalog = pricingCatalog as unknown as PricingCatalog;
const MONTHS_PER_YEAR = catalog.monthsPerYear;
const GORGIAS_TIERS = getGorgiasTiers();

type StorePreset = {
  id: string;
  label: string;
  inputs: Pick<ScenarioInputs, "tickets" | "aiRate" | "seats">;
};

const STORE_PRESETS: StorePreset[] = [
  {
    id: "early-store",
    label: "Early store",
    inputs: { tickets: 300, aiRate: 20, seats: 1 },
  },
  {
    id: "growing-dtc",
    label: "Growing DTC",
    inputs: { tickets: 1_500, aiRate: 40, seats: 3 },
  },
  {
    id: "peak-surge",
    label: "Peak surge",
    inputs: { tickets: 4_000, aiRate: 50, seats: 5 },
  },
];

function presetMatches(
  preset: StorePreset,
  inputs: ScenarioInputs,
): boolean {
  return (
    inputs.tickets === preset.inputs.tickets &&
    inputs.aiRate === preset.inputs.aiRate &&
    inputs.seats === preset.inputs.seats
  );
}

function seatLabel(seats: number) {
  return seats === 1 ? "seat" : "seats";
}

function CopyComparisonBriefButton({ text }: { text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("error");
    }
  }

  const label =
    status === "copied"
      ? "Copied"
      : status === "error"
        ? "Copy failed"
        : "Copy comparison brief";

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex min-h-11 items-center border border-line px-4 py-2 text-xs uppercase tracking-[0.12em] text-muted hover:border-ink hover:text-ink"
    >
      <span aria-live="polite">{label}</span>
    </button>
  );
}

function CoverageBadge({ coverage }: { coverage: AiCoverage }) {
  const caution = coverage === "human-only";
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-[11px] uppercase tracking-[0.1em] ${
        caution ? "border-accent text-accent" : "border-line text-muted"
      }`}
    >
      {AI_COVERAGE_LABELS[coverage]}
    </span>
  );
}

function ProductFitNotes({ meta }: { meta: ProductDisplayMeta }) {
  if (!meta.bestFor && !meta.tradeoffNote) return null;
  return (
    <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-xs leading-5">
      {meta.bestFor ? (
        <div>
          <dt className="uppercase tracking-[0.1em] text-muted">Best for</dt>
          <dd className="mt-0.5 text-ink">{meta.bestFor}</dd>
        </div>
      ) : null}
      {meta.tradeoffNote ? (
        <div>
          <dt className="uppercase tracking-[0.1em] text-muted">Trade-off</dt>
          <dd className="mt-0.5 text-muted">{meta.tradeoffNote}</dd>
        </div>
      ) : null}
    </dl>
  );
}

const wholeMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  maximumFractionDigits: 0,
});
const preciseMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: catalog.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const wholeNumber = new Intl.NumberFormat("en-US");

function money(value: number) {
  return wholeMoney.format(value);
}

function moneyPrecise(value: number) {
  return preciseMoney.format(value);
}

function count(value: number) {
  return wholeNumber.format(Math.round(value));
}

function RangeField({
  id,
  label,
  hint,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  // Typing stays local until blur/Enter: clamping on every keystroke broke
  // normal typing (clearing 1000 to type 2000 snapped to the 100 minimum,
  // then the next digits piled up to the 5000 maximum). Clamp only on commit;
  // an empty or invalid draft reverts to the current value.
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  function commit(raw: string) {
    const parsed = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const next = clamp(parsed, min, max);
    setDraft(String(next));
    if (next !== value) onChange(next);
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={`${id}-range`} className="text-sm font-medium">
          {label}
        </label>
        <input
          id={`${id}-number`}
          type="number"
          min={min}
          max={max}
          step={step}
          value={draft}
          aria-label={`${label} value`}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={(event) => commit(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          className="w-24 border-b border-line bg-transparent pb-1 text-right font-mono text-sm focus:border-accent focus:outline-none"
        />
      </div>
      <input
        id={`${id}-range`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-4 w-full accent-accent"
      />
      <p className="mt-2 text-xs leading-5 text-muted">{hint}</p>
    </div>
  );
}

function AssumptionField({
  id,
  label,
  value,
  step,
  min = 0,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  step: number;
  min?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-xs text-muted">
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={(event) => {
          const parsed = Number(event.target.value);
          onChange(Number.isFinite(parsed) ? Math.max(min, parsed) : min);
        }}
        className="mt-1 w-full border-b border-line bg-transparent pb-1 font-mono text-sm focus:border-accent focus:outline-none"
      />
    </div>
  );
}

export default function GorgiasCostCalculator() {
  const [inputs, setInputs] = useState<ScenarioInputs>(() => getDefaultInputs());
  const [assumptions, setAssumptions] = useState<ModelAssumptions>(
    () => getDefaultAssumptions(),
  );

  const monthlyModel = useMemo(
    () => computeScenario(inputs, assumptions, "monthly"),
    [inputs, assumptions],
  );
  const annualModel = useMemo(
    () => computeScenario(inputs, assumptions, "annual"),
    [inputs, assumptions],
  );
  const model = inputs.billing === "annual" ? annualModel : monthlyModel;
  const currentMonthly = model.gorgias.monthly;
  const currentAnnualized = currentMonthly * MONTHS_PER_YEAR;

  const cycleLabel = inputs.billing === "annual" ? "annual" : "monthly";

  const brief = useMemo(
    () => buildComparisonBrief({ inputs, assumptions, catalog }),
    [inputs, assumptions],
  );

  // Closing strip: the cheapest modeled alternative at the visitor's own
  // numbers, computed live from the same scenario as the cards above.
  const bestCard = model.comparisons.reduce((a, b) => {
    const av = inputs.billing === "annual" ? a.annual : a.monthly;
    const bv = inputs.billing === "annual" ? b.annual : b.monthly;
    return bv < av ? b : a;
  });
  const bestMonthly =
    inputs.billing === "annual" ? bestCard.annual : bestCard.monthly;
  const bestDelta = currentMonthly - bestMonthly;

  function applyPreset(preset: StorePreset) {
    setInputs((current) => ({ ...current, ...preset.inputs }));
  }

  return (
    <div>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <section aria-labelledby="scenario-inputs">
          <h2
            id="scenario-inputs"
            className="font-serif text-2xl tracking-tight"
          >
            Scenario inputs
          </h2>
          <p className="mt-2 text-xs leading-6 text-muted">
            Outputs are scenario results, not vendor quotes.
          </p>

          <div className="mt-7">
            <p
              id="store-presets-label"
              className="text-xs uppercase tracking-[0.14em] text-muted"
            >
              Store presets
            </p>
            <div
              role="group"
              aria-labelledby="store-presets-label"
              className="mt-3 grid grid-cols-3 gap-2"
            >
              {STORE_PRESETS.map((preset) => {
                const active = presetMatches(preset, inputs);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(preset)}
                    className={`min-h-11 min-w-0 border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? "border-ink bg-ink text-paper"
                        : "border-line text-ink hover:border-ink"
                    }`}
                  >
                    <span className="block text-xs font-medium">
                      {preset.label}
                    </span>
                    <span
                      className={`mt-0.5 block font-mono text-[11px] leading-4 ${
                        active ? "text-paper/70" : "text-muted"
                      }`}
                    >
                      {count(preset.inputs.tickets)} tk · {preset.inputs.aiRate}%
                      AI · {preset.inputs.seats} {seatLabel(preset.inputs.seats)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 space-y-8">
            <RangeField
              id="tickets"
              label="Monthly ticket volume"
              hint="Tickets handled per month."
              min={catalog.uiBounds.tickets.min}
              max={catalog.uiBounds.tickets.max}
              step={catalog.uiBounds.tickets.step}
              value={inputs.tickets}
              onChange={(tickets) => setInputs({ ...inputs, tickets })}
            />
            <RangeField
              id="ai-rate"
              label="AI resolution rate"
              hint="Share of tickets resolved without a human agent."
              min={catalog.uiBounds.aiRate.min}
              max={catalog.uiBounds.aiRate.max}
              step={catalog.uiBounds.aiRate.step}
              value={inputs.aiRate}
              onChange={(aiRate) => setInputs({ ...inputs, aiRate })}
            />
            <RangeField
              id="seats"
              label="Active support seats"
              hint="Used for seat-based comparison plans. Gorgias Helpdesk tiers include seats."
              min={catalog.uiBounds.seats.min}
              max={catalog.uiBounds.seats.max}
              step={catalog.uiBounds.seats.step}
              value={inputs.seats}
              onChange={(seats) => setInputs({ ...inputs, seats })}
            />
          </div>

          <div className="mt-8">
            <p className="text-sm font-medium">Billing cycle</p>
            <div
              role="group"
              aria-label="Billing cycle"
              className="mt-3 inline-flex border border-line"
            >
              {(["monthly", "annual"] as const).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  aria-pressed={inputs.billing === cycle}
                  onClick={() => setInputs({ ...inputs, billing: cycle })}
                  className={`px-4 py-2 text-xs uppercase tracking-[0.12em] ${
                    inputs.billing === cycle
                      ? "bg-ink text-paper"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {cycle}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-5 text-muted">
              Annual rates are distinct per-month rates, not monthly × 12.
            </p>
          </div>

          <details className="mt-8 border-t border-line pt-5">
            <summary className="cursor-pointer text-sm font-medium hover:text-accent">
              Editable pricing assumptions
            </summary>
            <p className="mt-3 text-xs leading-6 text-muted">
              Overages beyond plan AI allowances can be
              higher; adjust the AI fee directly to test that risk.
            </p>

            <div className="mt-5">
              <label
                htmlFor="gorgias-tier"
                className="text-xs text-muted"
              >
                Gorgias Helpdesk tier
              </label>
              <select
                id="gorgias-tier"
                value={assumptions.gorgiasTier}
                onChange={(event) =>
                  setAssumptions({
                    ...assumptions,
                    gorgiasTier: event.target.value as GorgiasTierId,
                  })
                }
                className="mt-1 w-full border-b border-line bg-transparent pb-1 font-mono text-sm focus:border-accent focus:outline-none"
              >
                <option value="auto">Auto — cheapest eligible tier</option>
                {GORGIAS_TIERS.map((tier) => (
                  <option
                    key={tier.id}
                    value={tier.id}
                    disabled={
                      (tier.monthlyOnly && inputs.billing === "annual") ||
                      (tier.maxSeats !== undefined &&
                        inputs.seats > tier.maxSeats)
                    }
                  >
                    {tier.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 space-y-7">
              <RangeField
                id="ai-fee-monthly"
                label="AI resolution fee — monthly"
                hint={`Editable assumption: ${moneyPrecise(catalog.defaults.assumptions.aiFeeMonthly)}/resolution on monthly billing.`}
                min={catalog.uiBounds.aiFee.min}
                max={catalog.uiBounds.aiFee.max}
                step={catalog.uiBounds.aiFee.step}
                value={assumptions.aiFeeMonthly}
                onChange={(aiFeeMonthly) =>
                  setAssumptions({ ...assumptions, aiFeeMonthly })
                }
              />
              <RangeField
                id="ai-fee-annual"
                label="AI resolution fee — annual"
                hint={`Editable assumption: ${moneyPrecise(catalog.defaults.assumptions.aiFeeAnnual)}/resolution on annual billing.`}
                min={catalog.uiBounds.aiFee.min}
                max={catalog.uiBounds.aiFee.max}
                step={catalog.uiBounds.aiFee.step}
                value={assumptions.aiFeeAnnual}
                onChange={(aiFeeAnnual) =>
                  setAssumptions({ ...assumptions, aiFeeAnnual })
                }
              />
              <AssumptionField
                id="zipchat-replies"
                label="Zipchat AI replies per resolution"
                value={assumptions.zipchatRepliesPerResolution}
                step={catalog.uiBounds.zipchatReplies.step}
                min={catalog.uiBounds.zipchatReplies.min}
                onChange={(zipchatRepliesPerResolution) =>
                  setAssumptions({ ...assumptions, zipchatRepliesPerResolution })
                }
              />
            </div>
          </details>
        </section>

        <section aria-labelledby="modeled-estimate">
          <h2
            id="modeled-estimate"
            className="font-serif text-2xl tracking-tight"
          >
            Gorgias-style modeled baseline
          </h2>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-muted">
            Auto mode selects the cheapest eligible Helpdesk
            tier; AI resolutions are charged on top of ticket overages.
          </p>

          <div className="mt-6 border-t border-line pt-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted">
              Selected Helpdesk tier
            </p>
            <p className="mt-1 font-serif text-xl">
              {model.gorgias.tier.label}
              {model.gorgias.autoSelected ? (
                <span className="ml-2 text-xs uppercase tracking-[0.12em] text-muted">
                  auto-selected
                </span>
              ) : null}
            </p>
          </div>

          <dl className="mt-6 grid gap-x-10 gap-y-3 sm:grid-cols-2">
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Helpdesk base / mo</dt>
              <dd className="font-mono">{moneyPrecise(model.gorgias.rate)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Included tickets</dt>
              <dd className="font-mono">
                {count(model.gorgias.includedTickets)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">AI-resolved tickets</dt>
              <dd className="font-mono">{count(model.aiResolutions)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Human-handled tickets</dt>
              <dd className="font-mono">{count(model.humanTickets)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Overage tickets</dt>
              <dd className="font-mono">
                {count(model.gorgias.overageTickets)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Ticket overage charge</dt>
              <dd className="font-mono">
                {moneyPrecise(model.gorgias.ticketOverage)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">AI resolution charge</dt>
              <dd className="font-mono">
                {moneyPrecise(model.gorgias.aiCharges)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Gorgias seat charge</dt>
              <dd className="font-mono">{money(0)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-5 text-muted">
            Helpdesk tiers include seats; no separate Gorgias seat fee is added
            here.
          </p>

          <div className="mt-6 grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                Effective cost / ticket
              </p>
              <p className="tnum mt-1 font-serif text-2xl">
                {formatCostPerTicket(
                  computeEffectiveCostPerTicket(
                    model.gorgias.monthly,
                    inputs.tickets,
                  ),
                )}
                <span className="ml-1 font-sans text-xs text-muted">
                  / ticket
                </span>
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">
                All-in modeled bill spread over monthly ticket volume.
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                Variable usage share
              </p>
              <p className="tnum mt-1 font-serif text-2xl">
                {formatVariableUsageShare(
                  computeVariableUsageShare(model.gorgias),
                )}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">
                of bill is overage + AI charges, not the fixed tier rate.
              </p>
            </div>
          </div>

          <div className="mt-7 grid gap-4 border-t border-line pt-6 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                Effective monthly — monthly plan
              </p>
              <p className="tnum mt-1 font-serif text-2xl">
                {money(monthlyModel.gorgias.monthly)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                Effective monthly — annual plan
              </p>
              <p className="tnum mt-1 font-serif text-2xl">
                {money(annualModel.gorgias.monthly)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                Annualized 12-month ({cycleLabel})
              </p>
              <p className="mt-1 font-mono text-lg">
                {money(currentAnnualized)}
              </p>
            </div>
          </div>
        </section>
      </div>

      <section
        className="mt-16 border-t border-line pt-10"
        aria-labelledby="comparison"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="comparison"
            className="font-serif text-2xl tracking-tight sm:text-3xl"
          >
            Side-by-side comparison
          </h2>
          <CopyComparisonBriefButton text={brief} />
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          Each card uses its own published billing structure. Text, HelpDesk
          and LiveChat share the unified Text-family per-seat pricing, with
          AI agents included in the plans. Every figure is a modeled estimate
          based on public November 2026 pricing — verify live pricing on vendor
          site.
        </p>

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {model.comparisons.map((card) => {
            const delta = (inputs.billing === "annual" ? card.annual : card.monthly) - currentMonthly;
            const meta = getProductDisplayMeta(card.key);
            const cardPerTicket = computeEffectiveCostPerTicket(
              card.monthly,
              inputs.tickets,
            );

            return (
              <article
                key={card.key}
                className="card flex flex-col p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                  <div>
                    <h3 className="font-serif text-lg">{card.label}</h3>
                    {isAiCoverage(meta.aiCoverage) ? (
                      <div className="mt-2">
                        <CoverageBadge coverage={meta.aiCoverage} />
                      </div>
                    ) : null}
                  </div>
                  <span className="text-xs uppercase tracking-[0.12em] text-muted">
                    {card.category}
                  </span>
                </div>

                <dl className="mt-5 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Effective monthly (monthly plan)</dt>
                    <dd className="font-mono">{money(card.monthly)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Effective monthly (annual plan)</dt>
                    <dd className="font-mono">{money(card.annual)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Annualized 12-month ({cycleLabel})</dt>
                    <dd className="font-mono">
                      {money(
                        (inputs.billing === "annual" ? card.annual : card.monthly) *
                          MONTHS_PER_YEAR,
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Delta vs Gorgias ({cycleLabel})</dt>
                    <dd className="font-mono">
                      {delta === 0
                        ? "Same"
                        : `${delta > 0 ? "+" : "−"}${money(Math.abs(delta))}`}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-xs leading-5 text-muted">
                  {cardPerTicket === null
                    ? "Cost / ticket: —"
                    : `~${formatCostPerTicket(cardPerTicket)} / ticket at ${count(inputs.tickets)} tickets`}
                </p>
                {meta.aiCoverage === "human-only" ? (
                  <p className="mt-2 text-xs leading-5 text-accent">
                    {NOT_LIKE_FOR_LIKE_NOTE}
                  </p>
                ) : null}

                <p className="mt-4 text-xs leading-6 text-muted">
                  {card.detail}
                </p>

                <ProductFitNotes meta={meta} />

                <div className="mt-auto border-t border-line pt-5">
                  <VendorCta
                    affiliateKey={card.key}
                    subId={CALCULATOR_SUB_ID}
                    modeledMonthly={
                      inputs.billing === "annual" ? card.annual : card.monthly
                    }
                  />
                </div>
              </article>
            );
          })}
        </div>

        {bestDelta > 0 ? (
          <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-card border border-accent/50 bg-accent-soft/50 p-5 shadow-card">
            <p className="max-w-xl text-sm leading-7">
              At your numbers,{" "}
              <span className="font-medium">{bestCard.label}</span> models{" "}
              <span className="tnum font-medium text-positive">
                {money(bestDelta)}/mo less
              </span>{" "}
              than the Gorgias baseline.
              {bestCard.key === "zipchat"
                ? " Zipchat is presented as modeled data only on this site — it has no partner link yet."
                : ""}
            </p>
            {bestCard.key === "zipchat" ? (
              <Link href="/zipchat-pricing" className="btn-vendor">
                See the Zipchat pricing breakdown →
              </Link>
            ) : (
              <VendorCta
                affiliateKey={bestCard.key}
                subId={CALCULATOR_SUB_ID}
                modeledMonthly={bestMonthly}
              />
            )}
          </div>
        ) : null}

        <p className="mt-10 border-t border-line pt-6 text-xs leading-5 text-muted">
          Want an email if these 6 vendors change public pricing?{" "}
          <a
            href={PRICING_ALERT_MAILTO}
            className="underline decoration-line underline-offset-4 hover:text-accent hover:decoration-accent"
          >
            Request alerts
          </a>
        </p>
      </section>
    </div>
  );
}
