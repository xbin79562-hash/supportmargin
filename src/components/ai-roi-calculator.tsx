"use client";

import { useEffect, useMemo, useState } from "react";
import pricingCatalog from "@/data/pricing-catalog.json";
import {
  clamp,
  getDefaultInputs,
  type PricingCatalog,
} from "@/lib/pricing/engine";
import {
  computeRoi,
  ROI_DEFAULT_HUMAN_COST_PER_TICKET,
  ROI_DEFAULT_SETUP_COST,
  ROI_DEFAULT_VENDOR,
  ROI_VENDOR_OPTIONS,
  type RoiBilling,
  type RoiInputs,
  type RoiVendorKey,
} from "@/lib/pricing/roi";

const catalog = pricingCatalog as unknown as PricingCatalog;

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

function signedMoney(value: number) {
  if (value === 0) return money(0);
  return `${value > 0 ? "+" : "−"}${money(Math.abs(value))}`;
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

function MoneyField({
  id,
  label,
  hint,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="font-mono text-sm text-muted">$</span>
        <input
          id={id}
          type="number"
          min={0}
          step={step}
          value={value}
          onChange={(event) => {
            const parsed = Number(event.target.value);
            onChange(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
          }}
          className="w-full border-b border-line bg-transparent pb-1 font-mono text-sm focus:border-accent focus:outline-none"
        />
      </div>
      <p className="mt-2 text-xs leading-5 text-muted">{hint}</p>
    </div>
  );
}

export default function AiRoiCalculator() {
  const defaults = getDefaultInputs();
  const [inputs, setInputs] = useState<RoiInputs>({
    tickets: defaults.tickets,
    aiRate: defaults.aiRate,
    humanCostPerTicket: ROI_DEFAULT_HUMAN_COST_PER_TICKET,
    setupCost: ROI_DEFAULT_SETUP_COST,
    vendor: ROI_DEFAULT_VENDOR,
    billing: defaults.billing,
  });

  const result = useMemo(() => computeRoi(inputs), [inputs]);
  const selectedOption = ROI_VENDOR_OPTIONS.find(
    (option) => option.key === inputs.vendor,
  );

  return (
    <div>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <section aria-labelledby="roi-inputs">
          <h2 id="roi-inputs" className="font-serif text-2xl tracking-tight">
            Your support volume
          </h2>
          <p className="mt-2 text-xs leading-6 text-muted">
            Outputs are modeled estimates, not vendor quotes
            or savings guarantees.
          </p>

          <div className="mt-8 space-y-8">
            <RangeField
              id="roi-tickets"
              label="Monthly ticket volume"
              hint="Tickets handled per month, before any AI deflection."
              min={catalog.uiBounds.tickets.min}
              max={catalog.uiBounds.tickets.max}
              step={catalog.uiBounds.tickets.step}
              value={inputs.tickets}
              onChange={(tickets) => setInputs({ ...inputs, tickets })}
            />
            <RangeField
              id="roi-ai-rate"
              label="Expected AI resolution rate"
              hint="Share of tickets you expect AI to resolve without a human agent. Use a rate you have measured or piloted — this site publishes no benchmark rate."
              min={catalog.uiBounds.aiRate.min}
              max={catalog.uiBounds.aiRate.max}
              step={catalog.uiBounds.aiRate.step}
              value={inputs.aiRate}
              onChange={(aiRate) => setInputs({ ...inputs, aiRate })}
            />
            <MoneyField
              id="roi-human-cost"
              label="Loaded human cost per ticket"
              hint="Your own fully loaded cost of one human-handled ticket (payroll, tools, overhead). The $5.00 starting value is a placeholder, not a benchmark — replace it with your figure."
              step={0.25}
              value={inputs.humanCostPerTicket}
              onChange={(humanCostPerTicket) =>
                setInputs({ ...inputs, humanCostPerTicket })
              }
            />
            <MoneyField
              id="roi-setup-cost"
              label="One-time setup or migration cost"
              hint="Implementation, training or migration spend you want the savings to pay back. Leave at $0 if there is none."
              step={50}
              value={inputs.setupCost}
              onChange={(setupCost) => setInputs({ ...inputs, setupCost })}
            />
          </div>

          <div className="mt-8">
            <label htmlFor="roi-vendor" className="text-sm font-medium">
              AI option
            </label>
            <select
              id="roi-vendor"
              value={inputs.vendor}
              onChange={(event) =>
                setInputs({
                  ...inputs,
                  vendor: event.target.value as RoiVendorKey,
                })
              }
              className="mt-2 w-full border-b border-line bg-transparent pb-1 font-mono text-sm focus:border-accent focus:outline-none"
            >
              {ROI_VENDOR_OPTIONS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
            {selectedOption ? (
              <div className="mt-3 space-y-2 text-xs leading-5 text-muted">
                <p>
                  <span className="uppercase tracking-[0.1em]">Covers:</span>{" "}
                  {selectedOption.includes}
                </p>
                <p>
                  <span className="uppercase tracking-[0.1em]">
                    Not included:
                  </span>{" "}
                  {selectedOption.excludes}
                </p>
              </div>
            ) : null}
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
                  onClick={() =>
                    setInputs({ ...inputs, billing: cycle as RoiBilling })
                  }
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
              Annual rates are the catalog&apos;s per-month annual-billing
              rates, where the vendor publishes them.
            </p>
          </div>
        </section>

        <section aria-labelledby="roi-results">
          <h2 id="roi-results" className="font-serif text-2xl tracking-tight">
            Modeled estimate
          </h2>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-muted">
            The formulas are published in full in the method
            section below; every price comes from the pricing catalog
            (verified {catalog.verifiedAt}).
          </p>

          <dl className="mt-6 grid gap-x-10 gap-y-3 sm:grid-cols-2">
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">AI-resolved tickets / mo</dt>
              <dd className="font-mono">{count(result.aiResolutions)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Human-handled tickets / mo</dt>
              <dd className="font-mono">{count(result.humanHandledTickets)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Human cost today (all tickets)</dt>
              <dd className="font-mono">{money(result.baselineHumanCost)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Human cost after AI</dt>
              <dd className="font-mono">{money(result.remainingHumanCost)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Labor the AI layer takes over</dt>
              <dd className="font-mono">{money(result.avoidedHumanCost)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">AI plan cost / mo</dt>
              <dd className="font-mono">{money(result.aiPlanCost)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-5 text-muted">
            Plan detail: {result.aiPlanDetail}.
          </p>

          <div className="mt-7 grid gap-4 border-t border-line pt-6 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                Net saving / month
              </p>
              <p className="mt-1 font-serif text-2xl">
                {signedMoney(result.netMonthlySaving)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                Net saving / year
              </p>
              <p className="mt-1 font-serif text-2xl">
                {signedMoney(result.netAnnualSaving)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                Effective AI cost / resolution
              </p>
              <p className="mt-1 font-serif text-2xl">
                {result.effectiveAiCostPerResolution === null
                  ? "—"
                  : moneyPrecise(result.effectiveAiCostPerResolution)}
              </p>
            </div>
          </div>

          <dl className="mt-6 grid gap-x-10 gap-y-3 sm:grid-cols-2">
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Break-even AI resolution rate</dt>
              <dd className="font-mono">
                {result.breakEvenRatePercent === null
                  ? "—"
                  : `${result.breakEvenRatePercent}%`}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2 text-sm">
              <dt className="text-muted">Payback on setup cost</dt>
              <dd className="font-mono">
                {result.paybackMonths === null
                  ? "No payback at these inputs"
                  : result.paybackMonths === 0
                    ? "Immediate (no setup cost)"
                    : `${result.paybackMonths} months`}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-5 text-muted">
            Break-even is the resolution rate at which the labor AI takes
            over exactly covers the plan cost at the tier your entered rate
            selects. Below it, this option costs more than the labor it
            replaces on these inputs — a modeled estimate, not a forecast.
          </p>
        </section>
      </div>
    </div>
  );
}
