"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Calculator, Info, RotateCcw, ShieldAlert, Wrench } from "lucide-react";
import { EnergyWasteEstimator } from "@/components/tools/EnergyWasteEstimator";
import { applianceCategories } from "@/data/catalog";
import { MARKET_CURRENCY } from "@/lib/market/market";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useMarket } from "@/lib/market/market-context";
import {
  calculateFixOrReplace,
  FIX_OR_REPLACE_DEFAULTS,
  type FixOrReplaceInput,
  type FixOrReplaceResult,
} from "@/lib/diagnostics/fix-vs-replace";

type Currency = "USD" | "GBP" | "EUR";

const CURRENCIES: Currency[] = ["USD", "GBP", "EUR"];
type HandoffInputKey = "repairCost" | "replacementCost" | "installationCost" | "ageYears" | "expectedLifeYears" | "monthlyEnergySavings";
const HANDOFF_REQUIRED_INPUTS: readonly HandoffInputKey[] = ["repairCost", "replacementCost", "installationCost", "ageYears", "expectedLifeYears"];

function formatMoney(value: number, currency: Currency): string {
  const locale = currency === "USD" ? "en-US" : currency === "GBP" ? "en-GB" : "en-IE";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function readNonnegativeParam(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

interface NumberFieldProps {
  id: string;
  label: string;
  hint?: string;
  value: number | "";
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number | undefined) => void;
}

function NumberField({ id, label, hint, value, min = 0, max = 100000, step = 1, onChange }: NumberFieldProps) {
  return (
    <label htmlFor={id} className="block text-sm font-medium text-ink">
      {label}
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const raw = event.target.value;
          if (raw.trim() === "") {
            onChange(undefined);
            return;
          }
          const next = Number(raw);
          onChange(Number.isFinite(next) ? Math.min(max, Math.max(min, next)) : undefined);
        }}
        className="mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink"
      />
      {hint && (
        <span id={`${id}-hint`} className="mt-1 block text-xs font-normal leading-5 text-ink-soft">
          {hint}
        </span>
      )}
    </label>
  );
}

const VERDICT_STYLES: Record<
  FixOrReplaceResult["verdict"],
  { label: string; title: string; wrapper: string; badge: string; Icon: typeof Wrench }
> = {
  repair: {
    label: "Repair",
    title: "Repairing looks like the better bet",
    wrapper: "border-diy-600 bg-diy-50",
    badge: "bg-diy-100 text-diy-900",
    Icon: Wrench,
  },
  replace: {
    label: "Replace",
    title: "Replacement is the stronger case",
    wrapper: "border-pro-600 bg-pro-50",
    badge: "bg-pro-100 text-pro-900",
    Icon: ShieldAlert,
  },
  close_call: {
    label: "Close call",
    title: "Too close to call — get a second quote",
    wrapper: "border-safety-500 bg-safety-50",
    badge: "bg-safety-100 text-safety-900",
    Icon: Calculator,
  },
};

export function FixOrReplaceCalculator() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const { market, marketReady, marketVersion } = useMarket();
  const isHandoff = searchParams.get("handoff") === "diagnostic";
  const sourceBrand = searchParams.get("brand")?.trim().slice(0, 80);
  const sourceCode = searchParams.get("code")?.trim().slice(0, 100);
  const sourceApplianceSlug = searchParams.get("appliance")?.trim();
  const sourceAppliance = applianceCategories.find((item) => item.slug === sourceApplianceSlug)?.label;
  const sourceCurrency = searchParams.get("currency");
  const [currency, setCurrency] = useState<Currency>(
    sourceCurrency === "USD" || sourceCurrency === "GBP" || sourceCurrency === "EUR"
      ? sourceCurrency
      : MARKET_CURRENCY[market],
  );
  const [input, setInput] = useState<FixOrReplaceInput>(() => {
    const defaults: FixOrReplaceInput = {
      ...FIX_OR_REPLACE_DEFAULTS,
      repairCost: readNonnegativeParam(searchParams.get("repair")) ?? FIX_OR_REPLACE_DEFAULTS.repairCost,
      replacementCost:
        readNonnegativeParam(searchParams.get("replace")) ?? FIX_OR_REPLACE_DEFAULTS.replacementCost,
    };
    return isHandoff
      ? { ...defaults, repairCost: 0, replacementCost: 0, installationCost: 0, ageYears: 0, expectedLifeYears: 6, monthlyEnergySavings: 0 }
      : defaults;
  });
  const [handoffEntered, setHandoffEntered] = useState<Record<HandoffInputKey, boolean>>(() => ({
    repairCost: !isHandoff,
    replacementCost: !isHandoff,
    installationCost: !isHandoff,
    ageYears: !isHandoff,
    expectedLifeYears: !isHandoff,
    monthlyEnergySavings: !isHandoff,
  }));
  const [currencyNotice, setCurrencyNotice] = useState("");

  useEffect(() => {
    if (!marketReady) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const nextCurrency = MARKET_CURRENCY[market];
      const hasExplicitCurrency = sourceCurrency === "USD" || sourceCurrency === "GBP" || sourceCurrency === "EUR";
      if ((marketVersion > 0 || !hasExplicitCurrency) && currency !== nextCurrency) {
        setCurrency(nextCurrency);
        if (marketVersion > 0) {
          setInput((previous) => ({ ...previous, repairCost: 0, replacementCost: 0, installationCost: 0, monthlyEnergySavings: 0 }));
          if (isHandoff) {
            setHandoffEntered((previous) => ({ ...previous, repairCost: false, replacementCost: false, installationCost: false, monthlyEnergySavings: false }));
          }
          setCurrencyNotice(`Market changed to ${market} (${nextCurrency}). Cost amounts were cleared; enter local prices again. No currency conversion was performed.`);
        }
      }
    });
    return () => { cancelled = true; };
  }, [currency, isHandoff, market, marketReady, marketVersion, sourceCurrency]);

  const canCalculate = !isHandoff || HANDOFF_REQUIRED_INPUTS.every((key) => handoffEntered[key]);
  const result = useMemo(() => canCalculate ? calculateFixOrReplace(input) : undefined, [canCalculate, input]);
  const verdict = result ? VERDICT_STYLES[result.verdict] : undefined;
  const maxTotal = result ? Math.max(result.repairTotal, result.replaceTotal, 1) : 1;
  const money = (value: number) => formatMoney(value, currency);

  function update<K extends keyof FixOrReplaceInput>(key: K, value: FixOrReplaceInput[K]): void {
    setInput((previous) => ({ ...previous, [key]: value }));
  }

  function updateHandoffNumber(key: HandoffInputKey, value: number | undefined): void {
    setInput((previous) => ({ ...previous, [key]: value ?? 0 }));
    setHandoffEntered((previous) => ({ ...previous, [key]: value !== undefined }));
  }

  function selectCurrency(nextCurrency: Currency): void {
    if (nextCurrency === currency) return;
    setCurrency(nextCurrency);
    setInput((previous) => ({ ...previous, repairCost: 0, replacementCost: 0, installationCost: 0, monthlyEnergySavings: 0 }));
    if (isHandoff) {
      setHandoffEntered((previous) => ({ ...previous, repairCost: false, replacementCost: false, installationCost: false, monthlyEnergySavings: false }));
    }
    setCurrencyNotice(`Currency changed to ${nextCurrency}. Cost amounts were cleared; enter prices in the selected currency. No currency conversion was performed.`);
  }

  function applyEnergySavings(monthlySavings: number, nextCurrency: Currency): void {
    if (nextCurrency !== currency) {
      selectCurrency(nextCurrency);
      setInput((previous) => ({ ...previous, monthlyEnergySavings: monthlySavings }));
    } else {
      setInput((previous) => ({ ...previous, monthlyEnergySavings: monthlySavings }));
    }
    if (isHandoff) setHandoffEntered((previous) => ({ ...previous, monthlyEnergySavings: true }));
    document
      .getElementById("calculator-inputs-title")
      ?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    document.getElementById("energy-savings")?.focus();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
      <section aria-labelledby="calculator-inputs-title" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="calculator-inputs-title" className="text-lg font-semibold text-ink">
            {t("tools.ui.fixNumbers")}
          </h2>
          <div role="group" aria-label="Currency" className="inline-flex rounded-md border border-line p-0.5">
            {CURRENCIES.map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={currency === code}
                onClick={() => selectCurrency(code)}
                className={`min-h-[36px] rounded px-3 text-sm font-medium ${
                  currency === code ? "bg-primary-600 text-white" : "text-ink-soft hover:text-ink"
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
        {currencyNotice && <p role="status" aria-live="polite" className="mt-3 rounded-md border border-primary-200 bg-primary-50 p-3 text-sm leading-6 text-primary-900">{currencyNotice}</p>}
        {isHandoff && <p role="note" className="mt-3 rounded-md border border-safety-300 bg-safety-50 p-3 text-sm leading-6 text-ink">No example prices, age, or service-life values are prefilled from a diagnosis. Enter your actual local figures; no comparison is shown until the required details are supplied. Energy savings are optional and receive no credit unless entered.</p>}

        {sourceBrand && sourceCode && (
          <p role="status" className="mt-4 rounded-lg border border-primary-200 bg-primary-50 p-3 text-sm leading-6 text-primary-900">
            Comparing options for <strong>{[sourceBrand, sourceAppliance, sourceCode].filter(Boolean).join(" · ")}</strong>. Enter the actual repair quote and replacement price below; no price has been assumed.
          </p>
        )}

        <div className="mt-5 space-y-5">
          <NumberField
            id="repair-cost"
            label={t("tools.ui.repairQuote", { currency })}
            hint="The price you were quoted for this specific fault, parts and labour included."
            value={isHandoff && !handoffEntered.repairCost ? "" : input.repairCost}
            onChange={(value) => isHandoff ? updateHandoffNumber("repairCost", value) : update("repairCost", value ?? 0)}
          />
          <NumberField
            id="replacement-cost"
            label={t("tools.ui.newAppliancePrice", { currency })}
            hint="A like-for-like replacement, before delivery and installation."
            value={isHandoff && !handoffEntered.replacementCost ? "" : input.replacementCost}
            onChange={(value) => isHandoff ? updateHandoffNumber("replacementCost", value) : update("replacementCost", value ?? 0)}
          />
          <NumberField
            id="installation-cost"
            label={t("tools.ui.deliveryInstall", { currency })}
            hint="Connection, levelling, old-machine removal, or disposal."
            value={isHandoff && !handoffEntered.installationCost ? "" : input.installationCost ?? 0}
            onChange={(value) => isHandoff ? updateHandoffNumber("installationCost", value) : update("installationCost", value ?? 0)}
          />

          <div>
            <label htmlFor="age-years" className="flex items-center justify-between text-sm font-medium text-ink">
              <span>{t("tools.ui.applianceAge")}</span>
              <span className="font-mono text-ink-soft">{isHandoff && !handoffEntered.ageYears ? "Not entered" : `${input.ageYears} yr`}</span>
            </label>
            <input
              id="age-years"
              type="range"
              min={0}
              max={25}
              step={1}
              value={input.ageYears}
              aria-valuetext={isHandoff && !handoffEntered.ageYears ? "Not entered" : `${input.ageYears} years`}
              onChange={(event) => {
                update("ageYears", Number(event.target.value));
                if (isHandoff) setHandoffEntered((previous) => ({ ...previous, ageYears: true }));
              }}
              className="mt-2 w-full accent-primary-600"
            />
          </div>

          <div>
            <label htmlFor="expected-life" className="flex items-center justify-between text-sm font-medium text-ink">
              <span>{t("tools.ui.expectedLife")}</span>
              <span className="font-mono text-ink-soft">{isHandoff && !handoffEntered.expectedLifeYears ? "Not entered" : `${input.expectedLifeYears} yr`}</span>
            </label>
            <input
              id="expected-life"
              type="range"
              min={6}
              max={25}
              step={1}
              value={input.expectedLifeYears}
              aria-valuetext={isHandoff && !handoffEntered.expectedLifeYears ? "Not entered" : `${input.expectedLifeYears} years`}
              onChange={(event) => {
                update("expectedLifeYears", Number(event.target.value));
                if (isHandoff) setHandoffEntered((previous) => ({ ...previous, expectedLifeYears: true }));
              }}
              className="mt-2 w-full accent-primary-600"
            />
          </div>

          <NumberField
            id="energy-savings"
            label={t("tools.ui.monthlyEnergySaving", { currency })}
            hint={isHandoff ? "Optional. Leave blank to give no energy-saving credit; no savings are assumed." : "Optional. Leave at 0 if you do not want to credit efficiency gains."}
            value={isHandoff && !handoffEntered.monthlyEnergySavings ? "" : input.monthlyEnergySavings ?? 0}
            step={0.01}
            max={1000}
            onChange={(value) => isHandoff ? updateHandoffNumber("monthlyEnergySavings", value) : update("monthlyEnergySavings", value ?? 0)}
          />
        </div>

        {!isHandoff && (
          <button
            type="button"
            onClick={() => setInput(FIX_OR_REPLACE_DEFAULTS)}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line px-4 text-sm font-medium text-ink hover:border-primary-500 hover:bg-primary-50"
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            {t("tools.ui.resetExamples")}
          </button>
        )}
      </section>

      <section aria-labelledby="calculator-result-title" aria-live="polite" className="space-y-5">
        {!result || !verdict ? (
          <div className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
            <h2 id="calculator-result-title" className="text-xl font-semibold text-ink">{t("tools.ui.noComparison")}</h2>
            <p className="mt-3 text-sm leading-6 text-ink-soft">Enter your actual repair quote, like-for-like replacement price, delivery/installation cost, appliance age, and expected service life. These values are not inferred from the diagnostic code.</p>
          </div>
        ) : (
          <>
        <div className={`rounded-xl border-2 p-5 sm:p-6 ${verdict.wrapper}`}>
          <div className="flex items-start gap-3">
            <verdict.Icon aria-hidden="true" className="mt-1 h-7 w-7 shrink-0" />
            <div>
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${verdict.badge}`}>
                {verdict.label}
              </span>
              <h2 id="calculator-result-title" className="mt-2 text-2xl font-semibold text-ink">
                {verdict.title}
              </h2>
            </div>
          </div>

          <p className="mt-4 leading-7 text-ink">
            Over the next <strong>{result.horizonYears}</strong>{" "}
            {result.horizonYears === 1 ? "year" : "years"} we estimate{" "}
            <strong>{money(result.repairTotal)}</strong> to keep this machine running versus{" "}
            <strong>{money(result.replaceTotal)}</strong> to replace it now
            {result.savingsFromRepair >= 0
              ? ` — about ${money(result.savingsFromRepair)} in favour of repair.`
              : ` — about ${money(Math.abs(result.savingsFromRepair))} in favour of replacement.`}
          </p>

          <div className="mt-5 space-y-3">
            <div>
              <div className="flex items-center justify-between text-sm text-ink">
                <span>{t("tools.ui.repairRoute")}</span>
                <span className="font-mono font-semibold">{money(result.repairTotal)}</span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-canvas/70">
                <div className="h-full rounded-full bg-diy-600" style={{ width: `${(result.repairTotal / maxTotal) * 100}%` }} />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-sm text-ink">
                <span>{t("tools.ui.replaceRoute")}</span>
                <span className="font-mono font-semibold">{money(result.replaceTotal)}</span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-canvas/70">
                <div className="h-full rounded-full bg-pro-600" style={{ width: `${(result.replaceTotal / maxTotal) * 100}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-canvas p-4">
            <p className="text-xs uppercase tracking-wide text-ink-soft">{t("tools.ui.lifeLeft")}</p>
            <p className="mt-1 text-xl font-semibold text-ink">{result.remainingLifeYears} yr</p>
          </div>
          <div className="rounded-lg border border-line bg-canvas p-4">
            <p className="text-xs uppercase tracking-wide text-ink-soft">{t("tools.ui.repairVsNew")}</p>
            <p className="mt-1 text-xl font-semibold text-ink">{result.repairCostSharePercent}%</p>
          </div>
          <div className="rounded-lg border border-line bg-canvas p-4">
            <p className="text-xs uppercase tracking-wide text-ink-soft">{t("tools.ui.annualUpkeep")}</p>
            <p className="mt-1 text-xl font-semibold text-ink">{money(result.annualMaintenanceBudget)}</p>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-5">
          <h3 className="font-semibold text-ink">{t("tools.ui.whyResult")}</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-soft">
            {result.reasons.map((reason) => (
              <li key={reason} className="flex gap-2">
                <ArrowRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-primary-600" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
          <details className="mt-4 rounded-lg bg-canvas-muted p-4 text-sm leading-6 text-ink-soft">
            <summary className="cursor-pointer font-medium text-ink">{t("tools.ui.howEstimateWorks")}</summary>
            <p className="mt-2">
              The repair route adds your quote, an annual maintenance budget of{" "}
              {money(result.annualMaintenanceBudget)} (higher for older machines), and the energy a
              new machine would save over the planning window. The replacement route is the purchase
              price plus delivery/installation. Nothing here is a price promise or financial advice.
            </p>
          </details>
          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-ink-soft">
            <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            Estimates only. Confirm parts, labour, and local call-out charges before deciding, and
            never repair gas, refrigerant, or mains-voltage faults yourself.
          </p>
        </div>
          </>
        )}
      </section>
      <div className="col-span-full">
        <EnergyWasteEstimator onApply={applyEnergySavings} />
      </div>
    </div>
  );
}
