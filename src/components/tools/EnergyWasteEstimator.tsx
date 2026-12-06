"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Info, Zap } from "lucide-react";
import {
  calculateEnergyWaste,
  ELECTRICITY_RATE_PRESETS,
  ENERGY_WASTE_PROFILES,
  type ElectricityRatePresetId,
  type EnergyWasteApplianceId,
  type EnergyWasteCurrency,
} from "@/lib/tools/energy-waste";
import type { Market } from "@/lib/market/market";
import { useMarket } from "@/lib/market/market-context";
import { useI18n } from "@/lib/i18n/i18n-context";

interface EnergyWasteEstimatorProps {
  onApply?: (monthlySavings: number, currency: EnergyWasteCurrency) => void;
}

const APPLIANCE_IDS = Object.keys(ENERGY_WASTE_PROFILES) as EnergyWasteApplianceId[];
const RATE_PRESET_IDS = Object.keys(ELECTRICITY_RATE_PRESETS) as ElectricityRatePresetId[];
const MARKET_RATE_PRESET: Readonly<Record<Market, ElectricityRatePresetId>> = { US: "US", UK: "UK", EU: "EU" };

function formatMoney(value: number, currency: EnergyWasteCurrency): string {
  const locale = currency === "USD" ? "en-US" : currency === "GBP" ? "en-GB" : "en-IE";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatKwh(value: number): string {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(value);
}

export function EnergyWasteEstimator({ onApply }: EnergyWasteEstimatorProps) {
  const { t } = useI18n();
  const { market, marketReady, marketVersion } = useMarket();
  const [applianceId, setApplianceId] = useState<EnergyWasteApplianceId>("refrigerator");
  const [conditionId, setConditionId] = useState(
    ENERGY_WASTE_PROFILES.refrigerator.conditions[0].id,
  );
  const [annualUseKwh, setAnnualUseKwh] = useState(
    ENERGY_WASTE_PROFILES.refrigerator.defaultAnnualKwh,
  );
  const [ratePresetId, setRatePresetId] = useState<ElectricityRatePresetId>("US");
  const [electricityRate, setElectricityRate] = useState(
    ELECTRICITY_RATE_PRESETS.US.rate,
  );
  const [currency, setCurrency] = useState<EnergyWasteCurrency>(
    ELECTRICITY_RATE_PRESETS.US.currency,
  );
  const [applied, setApplied] = useState(false);

  const profile = ENERGY_WASTE_PROFILES[applianceId];
  const estimate = useMemo(
    () => calculateEnergyWaste(applianceId, conditionId, annualUseKwh, electricityRate),
    [applianceId, conditionId, annualUseKwh, electricityRate],
  );

  useEffect(() => {
    if (!marketReady) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const presetId = MARKET_RATE_PRESET[market];
      const preset = ELECTRICITY_RATE_PRESETS[presetId];
      setRatePresetId(presetId);
      setElectricityRate(preset.rate);
      setCurrency(preset.currency);
      setApplied(false);
    });
    return () => { cancelled = true; };
  }, [market, marketReady, marketVersion]);

  function selectAppliance(nextId: EnergyWasteApplianceId): void {
    const nextProfile = ENERGY_WASTE_PROFILES[nextId];
    setApplianceId(nextId);
    setConditionId(nextProfile.conditions[0].id);
    setAnnualUseKwh(nextProfile.defaultAnnualKwh);
    setApplied(false);
  }

  function selectRatePreset(nextId: ElectricityRatePresetId): void {
    const preset = ELECTRICITY_RATE_PRESETS[nextId];
    setRatePresetId(nextId);
    setElectricityRate(preset.rate);
    setCurrency(preset.currency);
    setApplied(false);
  }

  return (
    <section
      id="energy-waste"
      aria-labelledby="energy-waste-title"
      className="scroll-mt-24 rounded-xl border border-line bg-canvas p-5 sm:p-6"
    >
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
          <Zap aria-hidden="true" className="h-4 w-4" />
          {t("tools.ui.energyEstimate")}
        </p>
        <h2 id="energy-waste-title" className="mt-3 text-2xl font-semibold tracking-tight text-ink">
          {t("tools.ui.hiddenEnergyWaste")}
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Estimate the extra electricity a fault or older appliance might use. These are planning
          scenarios, not a diagnosis or a meter reading; for a better starting point, use the annual
          kWh from your appliance&rsquo;s energy label.
        </p>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label htmlFor="energy-appliance" className="block text-sm font-medium text-ink">
          {t("tools.ui.applianceTypeLabel")}
          <select
            id="energy-appliance"
            value={applianceId}
            onChange={(event) => selectAppliance(event.target.value as EnergyWasteApplianceId)}
            className="mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink"
          >
            {APPLIANCE_IDS.map((id) => (
              <option key={id} value={id}>
                {ENERGY_WASTE_PROFILES[id].label}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="energy-condition" className="block text-sm font-medium text-ink">
          {t("tools.ui.faultCondition")}
          <select
            id="energy-condition"
            value={conditionId}
            onChange={(event) => {
              setConditionId(event.target.value);
              setApplied(false);
            }}
            className="mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink"
          >
            {profile.conditions.map((condition) => (
              <option key={condition.id} value={condition.id}>
                {condition.label}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="energy-annual-use" className="block text-sm font-medium text-ink">
          {t("tools.ui.annualUse")}
          <input
            id="energy-annual-use"
            type="number"
            inputMode="decimal"
            min={0}
            max={50_000}
            step={1}
            value={annualUseKwh}
            onChange={(event) => {
              const next = event.target.value === "" ? 0 : Number(event.target.value);
              setAnnualUseKwh(Number.isFinite(next) ? Math.min(50_000, Math.max(0, next)) : 0);
              setApplied(false);
            }}
            aria-describedby="energy-annual-use-hint"
            className="mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink"
          />
          <span id="energy-annual-use-hint" className="mt-1 block text-xs font-normal leading-5 text-ink-soft">
            Illustrative starting value, not a product rating; replace it with the kWh/year on your energy label when available.
          </span>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label htmlFor="energy-rate-preset" className="block text-sm font-medium text-ink">
            {t("tools.ui.ratePreset")}
            <select
              id="energy-rate-preset"
              value={ratePresetId}
              onChange={(event) => selectRatePreset(event.target.value as ElectricityRatePresetId)}
              className="mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink"
            >
              {RATE_PRESET_IDS.map((id) => (
                <option key={id} value={id}>
                  {ELECTRICITY_RATE_PRESETS[id].label}
                </option>
              ))}
            </select>
          </label>

          <label htmlFor="energy-rate" className="block text-sm font-medium text-ink">
            {t("tools.ui.localRate", { currency })}
            <input
              id="energy-rate"
              type="number"
              inputMode="decimal"
              min={0}
              max={5}
              step={0.01}
              value={electricityRate}
              onChange={(event) => {
                const next = event.target.value === "" ? 0 : Number(event.target.value);
                setElectricityRate(Number.isFinite(next) ? Math.min(5, Math.max(0, next)) : 0);
                setApplied(false);
              }}
              aria-describedby="energy-rate-hint"
              className="mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink"
            />
            <span id="energy-rate-hint" className="mt-1 block text-xs font-normal leading-5 text-ink-soft">
              Per kWh; edit this to match your bill.
            </span>
          </label>
        </div>
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-ink-soft">
        <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          {estimate.condition.basis}{" "}
          <a
            href={estimate.condition.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-primary-700 underline underline-offset-2"
          >
            {estimate.condition.sourceLabel}
          </a>
          .
        </span>
      </p>

      <div
        role="region"
        aria-label={t("tools.ui.energyEstimate")}
        aria-live="polite"
        className="mt-5 grid gap-3 sm:grid-cols-3"
      >
        <div className="rounded-lg border border-line bg-canvas-muted p-4">
          <p className="text-xs uppercase tracking-wide text-ink-soft">{t("tools.ui.extraUse")}</p>
          <p className="mt-1 text-xl font-semibold text-ink">{formatKwh(estimate.extraKwhPerYear)} kWh</p>
          <p className="text-xs text-ink-soft">per year</p>
        </div>
        <div className="rounded-lg border border-line bg-canvas-muted p-4">
          <p className="text-xs uppercase tracking-wide text-ink-soft">{t("tools.ui.estimatedCost")}</p>
          <p className="mt-1 text-xl font-semibold text-ink">{formatMoney(estimate.annualCost, currency)}</p>
          <p className="text-xs text-ink-soft">per year</p>
        </div>
        <div className="rounded-lg border border-line bg-canvas-muted p-4">
          <p className="text-xs uppercase tracking-wide text-ink-soft">{t("tools.ui.fiveYearLoss")}</p>
          <p className="mt-1 text-xl font-semibold text-ink">{formatMoney(estimate.fiveYearCost, currency)}</p>
          <p className="text-xs text-ink-soft">at this rate, before rate changes</p>
        </div>
      </div>

      <p className="mt-4 text-xs leading-5 text-ink-soft">The regional rate is only a starting reference, not a current or local tariff. Check your bill and edit the rate; five-year costs assume it stays unchanged.</p>
      <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        {onApply ? (
          <button
            type="button"
            onClick={() => {
              onApply(estimate.monthlySavings, currency);
              setApplied(true);
            }}
            className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-primary-600 px-5 text-sm font-semibold text-white hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            {t("tools.ui.applyEnergy")}
          </button>
        ) : (
          <Link href="/fix-or-replace" className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-primary-600 px-5 text-sm font-semibold text-white hover:bg-primary-700">
            {t("tools.ui.openFixCalculator")}
          </Link>
        )}
        {applied && onApply && (
          <p role="status" className="text-sm leading-6 text-ink-soft">
            Applied {formatMoney(estimate.monthlySavings, currency)} per month to the comparison above.
          </p>
        )}
      </div>
    </section>
  );
}
