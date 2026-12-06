"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { REPAIR_FAULTS, type RepairFaultCategory } from "@/data/repair-benchmarks";
import { useMarket } from "@/lib/market/market-context";
import {
  isRepairCountryCurrencyPair,
  REPAIR_COUNTRY_CODES,
  REPAIR_COUNTRY_CURRENCIES,
  REPAIR_ERROR_CODE_PATTERN,
  type RepairCountry,
  type RepairCurrency,
} from "@/lib/repair-costs";
import type { CatalogAppliance } from "@/types/catalog";

interface RepairCostAggregate {
  count: number;
  median: number | null;
  min: number | null;
  max: number | null;
  earlyData: boolean;
  currency: RepairCurrency;
}

interface Props {
  appliance: CatalogAppliance;
  faultCategory?: RepairFaultCategory | "";
  brand?: string;
  errorCode?: string;
  idPrefix?: string;
}

const COUNTRY_LABELS: Record<RepairCountry, string> = {
  US: "United States",
  GB: "United Kingdom",
  AT: "Austria",
  BE: "Belgium",
  CY: "Cyprus",
  DE: "Germany",
  EE: "Estonia",
  ES: "Spain",
  FI: "Finland",
  FR: "France",
  GR: "Greece",
  HR: "Croatia",
  IE: "Ireland",
  IT: "Italy",
  LT: "Lithuania",
  LU: "Luxembourg",
  LV: "Latvia",
  MT: "Malta",
  NL: "Netherlands",
  PT: "Portugal",
  SI: "Slovenia",
  SK: "Slovakia",
};

const FIELD_CLASS = "mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink";

function defaultCountry(market: "US" | "UK" | "EU"): RepairCountry {
  return market === "US" ? "US" : market === "UK" ? "GB" : "DE";
}

function money(value: number | null, currency: RepairCurrency): string {
  if (value === null || !Number.isFinite(value)) return "Not enough reports";
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
}

function parseAggregate(value: unknown): RepairCostAggregate | null {
  if (typeof value !== "object" || value === null) return null;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.count !== "number" || !Number.isInteger(candidate.count) || candidate.count < 0 ||
    typeof candidate.earlyData !== "boolean" ||
    !(candidate.currency === "USD" || candidate.currency === "GBP" || candidate.currency === "EUR") ||
    !(candidate.median === null || typeof candidate.median === "number") ||
    !(candidate.min === null || typeof candidate.min === "number") ||
    !(candidate.max === null || typeof candidate.max === "number")
  ) return null;
  return {
    count: candidate.count,
    median: candidate.median,
    min: candidate.min,
    max: candidate.max,
    earlyData: candidate.earlyData,
    currency: candidate.currency as RepairCurrency,
  };
}

export function RepairCostWidget({ appliance, faultCategory, brand, errorCode, idPrefix = "repair-cost" }: Props) {
  const { market, marketReady, marketVersion } = useMarket();
  const [country, setCountry] = useState<RepairCountry>(() => defaultCountry(market));
  const [city, setCity] = useState("");
  const [selectedFault, setSelectedFault] = useState<RepairFaultCategory | "">(faultCategory ?? "");
  const [amount, setAmount] = useState("");
  const [diyOrPro, setDiyOrPro] = useState<"DIY" | "PRO">("PRO");
  const [aggregate, setAggregate] = useState<RepairCostAggregate | null>(null);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);
  const currency = REPAIR_COUNTRY_CURRENCIES[country];
  const code = errorCode?.trim().slice(0, 24) ?? "";
  const validErrorCode = code && REPAIR_ERROR_CODE_PATTERN.test(code) ? code : "";
  const faultLabel = useMemo(
    () => REPAIR_FAULTS.find((fault) => fault.id === selectedFault)?.label ?? "the selected repair category",
    [selectedFault],
  );

  useEffect(() => {
    if (faultCategory === undefined) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setSelectedFault(faultCategory);
    });
    return () => { cancelled = true; };
  }, [faultCategory]);

  useEffect(() => {
    if (!marketReady) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setCountry(defaultCountry(market));
    });
    return () => { cancelled = true; };
  }, [market, marketReady, marketVersion]);

  useEffect(() => {
    if (!selectedFault) {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) setAggregate(null);
      });
      return () => { cancelled = true; };
    }
    const params = new URLSearchParams({ appliance, faultCategory: selectedFault, country, currency });
    const normalizedCity = city.trim().replace(/\s+/gu, " ");
    if (normalizedCity) params.set("city", normalizedCity);
    if (brand) params.set("brand", brand);
    if (validErrorCode) params.set("errorCode", validErrorCode);
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      void fetch(`/api/repair-costs?${params.toString()}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error("Aggregate unavailable");
          const result = parseAggregate(await response.json());
          if (controller.signal.aborted) return;
          if (!result) throw new Error("Invalid aggregate");
          setAggregate(result);
          setLookupError("");
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) return;
          setAggregate(null);
          setLookupError("Community cost reports are temporarily unavailable. The published benchmark remains separate.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [appliance, brand, city, country, currency, refresh, selectedFault, validErrorCode]);

  async function submitReport(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!selectedFault || !city.trim() || !isRepairCountryCurrencyPair(country, currency)) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > 100000) {
      setMessage("Enter an amount greater than zero and no more than 100,000.");
      return;
    }
    setMessage("");
    try {
      const response = await fetch("/api/repair-costs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          appliance,
          ...(brand ? { brand } : {}),
          faultCategory: selectedFault,
          ...(validErrorCode ? { errorCode: validErrorCode } : {}),
          city: city.trim(),
          country,
          currency,
          amount: numericAmount,
          diyOrPro,
        }),
      });
      if (response.status === 409) {
        setMessage("A report for this repair category and city has already been shared from this browser or network.");
        return;
      }
      if (!response.ok) {
        setMessage("The report could not be saved. Check the city and amount, then try again.");
        return;
      }
      setAmount("");
      setMessage("Thanks. Your anonymous report was recorded for this city and repair category.");
      setRefresh((value) => value + 1);
    } catch {
      setMessage("The report could not be sent. Check your connection and try again.");
    }
  }

  return (
    <section aria-labelledby={`${idPrefix}-title`} className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
      <h2 id={`${idPrefix}-title`} className="text-lg font-semibold text-ink">What People Actually Paid</h2>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        Anonymous community-reported amounts for {faultLabel}. These reports are observations, not verified quotes, and are separate from published benchmark ranges.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label htmlFor={`${idPrefix}-country`} className="block text-sm font-medium text-ink">
          Country and currency
          <select id={`${idPrefix}-country`} value={country} onChange={(event) => {
            const next = event.target.value as RepairCountry;
            if (isRepairCountryCurrencyPair(next, REPAIR_COUNTRY_CURRENCIES[next])) setCountry(next);
          }} className={FIELD_CLASS}>
            {REPAIR_COUNTRY_CODES.map((value) => <option key={value} value={value}>{COUNTRY_LABELS[value]} ({REPAIR_COUNTRY_CURRENCIES[value]})</option>)}
          </select>
        </label>
        <label htmlFor={`${idPrefix}-city`} className="block text-sm font-medium text-ink">
          City (optional for lookup)
          <input id={`${idPrefix}-city`} value={city} onChange={(event) => setCity(event.target.value)} maxLength={60} autoComplete="off" className={FIELD_CLASS} placeholder="City only — no address or postcode" />
        </label>
        {!faultCategory && (
          <label htmlFor={`${idPrefix}-fault`} className="block text-sm font-medium text-ink sm:col-span-2">
            Repair category
            <select id={`${idPrefix}-fault`} value={selectedFault} onChange={(event) => setSelectedFault(event.target.value as RepairFaultCategory | "")} className={FIELD_CLASS}>
              <option value="">Choose the closest repair category</option>
              {REPAIR_FAULTS.map((fault) => <option key={fault.id} value={fault.id}>{fault.label}</option>)}
            </select>
          </label>
        )}
      </div>

      <div aria-live="polite" aria-busy={loading} className="mt-4 rounded-lg border border-line bg-canvas-muted p-4">
        {!selectedFault ? (
          <p className="text-sm text-ink-soft">Choose a repair category to see available reports.</p>
        ) : loading ? (
          <p className="text-sm text-ink-soft">Loading community reports…</p>
        ) : lookupError ? (
          <p className="text-sm text-ink-soft">{lookupError}</p>
        ) : aggregate && aggregate.count > 0 ? (
          <>
          {aggregate.earlyData ? (
              <p className="font-semibold text-ink">Early data: {aggregate.count} report{aggregate.count === 1 ? "" : "s"} so far. Exact price statistics are hidden until at least five reports are available.</p>
            ) : (
              <>
                <p className="font-semibold text-ink">{aggregate.count} anonymous community reports for {city.trim() || COUNTRY_LABELS[country]}.</p>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-xs text-ink-soft">Median</dt><dd className="mt-1 font-semibold text-ink">{money(aggregate.median, aggregate.currency)}</dd></div>
                  <div><dt className="text-xs text-ink-soft">Lowest</dt><dd className="mt-1 font-semibold text-ink">{money(aggregate.min, aggregate.currency)}</dd></div>
                  <div><dt className="text-xs text-ink-soft">Highest</dt><dd className="mt-1 font-semibold text-ink">{money(aggregate.max, aggregate.currency)}</dd></div>
                </dl>
              </>
            )}
          </>
        ) : aggregate ? (
          <p className="text-sm text-ink-soft">No community reports yet for this location and repair category. You can be the first to share what you paid.</p>
        ) : (
          <p className="text-sm text-ink-soft">Choose a repair category to see available reports.</p>
        )}
      </div>

      <details className="mt-4 rounded-lg border border-line p-4">
        <summary className="min-h-[44px] cursor-pointer py-2 font-semibold text-primary-700">Log what you paid</summary>
        <p className="mt-1 text-xs leading-5 text-ink-soft">Share only a broad city, amount, and repair category. Do not enter names, addresses, phone numbers, or other personal details.</p>
        <form onSubmit={submitReport} className="mt-3 space-y-3">
          <label htmlFor={`${idPrefix}-amount`} className="block text-sm font-medium text-ink">
            Amount paid ({currency})
            <input id={`${idPrefix}-amount`} type="number" inputMode="decimal" min="0.01" max="100000" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} className={FIELD_CLASS} placeholder="For example, 185.00" />
          </label>
          <label htmlFor={`${idPrefix}-work-type`} className="block text-sm font-medium text-ink">
            Work type
            <select id={`${idPrefix}-work-type`} value={diyOrPro} onChange={(event) => setDiyOrPro(event.target.value as "DIY" | "PRO")} className={FIELD_CLASS}>
              <option value="PRO">Professional repair</option>
              <option value="DIY">DIY parts or supplies</option>
            </select>
          </label>
          <button type="submit" disabled={!selectedFault || !city.trim()} className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-50">
            Submit anonymous report
          </button>
        </form>
      </details>
      {message && <p role="status" aria-live="polite" className="mt-3 text-sm leading-5 text-ink-soft">{message}</p>}
    </section>
  );
}
