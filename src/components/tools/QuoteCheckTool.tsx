"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, ExternalLink, Info, Wrench } from "lucide-react";
import { applianceCategories } from "@/data/catalog";
import {
  BENCHMARKED_APPLIANCE_FAULT_PAIRS,
  REPAIR_FAULTS,
  REPAIR_QUESTIONS,
  findRepairBenchmark,
  type RepairCurrency,
  type RepairFaultCategory,
} from "@/data/repair-benchmarks";
import { MARKET_CURRENCY } from "@/lib/market/market";
import { useMarket } from "@/lib/market/market-context";
import {
  buildFixOrReplaceHref,
  evaluateRepairQuote,
  formatQuote,
  parseQuoteAmount,
  type QuoteVerdict,
} from "@/lib/tools/quote-check";
import { APPLIANCE_CATEGORIES, type CatalogAppliance } from "@/types/catalog";

const CURRENCIES: { value: RepairCurrency; label: string }[] = [
  { value: "USD", label: "USD — US dollar ($)" },
  { value: "GBP", label: "GBP — British pound (£)" },
  { value: "EUR", label: "EUR — euro (€)" },
];

const INPUT_CLASS =
  "mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600";

const VERDICT_STYLES: Record<QuoteVerdict, { wrapper: string; icon: string }> = {
  fair: {
    wrapper: "border-diy-600 bg-diy-50 text-diy-900",
    icon: "text-diy-700",
  },
  "slightly-high": {
    wrapper: "border-safety-500 bg-safety-50 text-safety-900",
    icon: "text-safety-700",
  },
  "red-flag": {
    wrapper: "border-pro-600 bg-pro-50 text-pro-900",
    icon: "text-pro-700",
  },
};

interface QuoteForm {
  appliance: CatalogAppliance | "";
  fault: RepairFaultCategory | "";
  currency: RepairCurrency;
  quote: string;
}

const INITIAL_FORM: QuoteForm = {
  appliance: "",
  fault: "",
  currency: "USD",
  quote: "",
};

export function QuoteCheckTool() {
  const { market, marketReady, marketVersion } = useMarket();
  const [form, setForm] = useState<QuoteForm>(INITIAL_FORM);
  const [currencyNotice, setCurrencyNotice] = useState("");
  const [diagnosticContext, setDiagnosticContext] = useState({ brand: "", code: "" });
  const [sourceCurrency, setSourceCurrency] = useState<RepairCurrency | null>(null);
  const quoteValue = parseQuoteAmount(form.quote);

  const benchmark = useMemo(
    () => form.appliance && form.fault
      ? findRepairBenchmark(form.appliance, form.fault, form.currency)
      : undefined,
    [form.appliance, form.fault, form.currency],
  );

  const evaluation = useMemo(
    () => (benchmark && quoteValue !== undefined ? evaluateRepairQuote(quoteValue, benchmark) : undefined),
    [benchmark, quoteValue],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const applianceParam = params.get("appliance");
    const appliance = APPLIANCE_CATEGORIES.includes(applianceParam as CatalogAppliance)
      ? applianceParam as CatalogAppliance
      : "";
    const currencyParam = params.get("currency");
    const prefilledCurrency = CURRENCIES.some((currency) => currency.value === currencyParam)
      ? currencyParam as RepairCurrency
      : null;
    const brand = params.get("brand")?.trim().slice(0, 80) ?? "";
    const code = params.get("code")?.trim().slice(0, 100) ?? "";
    if (!appliance && !brand && !code && !prefilledCurrency) return;

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setForm((previous) => ({ ...previous, ...(appliance ? { appliance } : {}), ...(prefilledCurrency ? { currency: prefilledCurrency } : {}) }));
      setDiagnosticContext({ brand, code });
      setSourceCurrency(prefilledCurrency);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!marketReady) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const currency = marketVersion === 0 && sourceCurrency
        ? sourceCurrency
        : MARKET_CURRENCY[market] as RepairCurrency;
      setForm((previous) => previous.currency === currency
        ? previous
        : { ...previous, currency, quote: marketVersion > 0 ? "" : previous.quote });
      if (marketVersion > 0) {
        setCurrencyNotice("Market changed. The currency follows your market; any previous quote was cleared and not converted.");
      }
    });
    return () => { cancelled = true; };
  }, [market, marketReady, marketVersion, sourceCurrency]);

  function update<K extends keyof QuoteForm>(key: K, value: QuoteForm[K]): void {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function changeCurrency(currency: RepairCurrency): void {
    setForm((previous) => ({ ...previous, currency, quote: "" }));
    setCurrencyNotice("Currency changed. Re-enter your quote in the new currency; amounts are not converted.");
  }

  const fixOrReplaceHref = quoteValue !== undefined
    ? buildFixOrReplaceHref(quoteValue, form.currency)
    : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)] lg:items-start">
      <section
        aria-labelledby="quote-form-title"
        className="rounded-xl border border-line bg-canvas p-5 sm:p-6"
      >
        <h2 id="quote-form-title" className="text-lg font-semibold text-ink">
          Your repair details
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Choose the closest match, then enter the written technician quote. The comparison is a guide, not a diagnosis.
        </p>
        {(diagnosticContext.brand || diagnosticContext.code) && (
          <p className="mt-3 rounded-lg border border-primary-200 bg-primary-50 p-3 text-xs leading-5 text-primary-900">
            <strong>Diagnostic context:</strong>{" "}
            {[diagnosticContext.brand, diagnosticContext.code].filter(Boolean).join(" · ")}. Choose the repair category that matches the written quote; this context does not identify a failed part.
          </p>
        )}
        <p className="mt-3 rounded-lg border border-primary-200 bg-primary-50 p-3 text-xs leading-5 text-primary-900">
          Published benchmarks cover {BENCHMARKED_APPLIANCE_FAULT_PAIRS.size} of {APPLIANCE_CATEGORIES.length * REPAIR_FAULTS.length} appliance/fault combinations, across selected markets and currencies. Availability depends on your choices; unsupported combinations show no price rather than an invented or converted estimate.
        </p>

        <div className="mt-5 space-y-4">
          <label htmlFor="quote-appliance" className="block text-sm font-medium text-ink">
            Appliance
            <select
              id="quote-appliance"
              value={form.appliance}
              onChange={(event) => update("appliance", event.target.value as CatalogAppliance | "")}
              className={INPUT_CLASS}
            >
              <option value="">Choose an appliance</option>
              {applianceCategories.map((appliance) => (
                <option key={appliance.slug} value={appliance.slug}>{appliance.label}</option>
              ))}
            </select>
          </label>

          <label htmlFor="quote-fault" className="block text-sm font-medium text-ink">
            Suspected fault category
            <select
              id="quote-fault"
              value={form.fault}
              onChange={(event) => update("fault", event.target.value as RepairFaultCategory | "")}
              className={INPUT_CLASS}
            >
              <option value="">Choose a fault category</option>
              {REPAIR_FAULTS.map((fault) => (
                <option key={fault.id} value={fault.id}>{fault.label}</option>
              ))}
            </select>
          </label>

          <label htmlFor="quote-currency" className="block text-sm font-medium text-ink">
            Currency
            <select
              id="quote-currency"
              value={form.currency}
              onChange={(event) => changeCurrency(event.target.value as RepairCurrency)}
              className={INPUT_CLASS}
            >
              {CURRENCIES.map((currency) => (
                <option key={currency.value} value={currency.value}>{currency.label}</option>
              ))}
            </select>
          </label>

          {currencyNotice && (
            <p role="status" className="text-xs leading-5 text-ink-soft">{currencyNotice}</p>
          )}

          <label htmlFor="technician-quote" className="block text-sm font-medium text-ink">
            Technician&apos;s quote ({form.currency})
            <input
              id="technician-quote"
              type="number"
              inputMode="decimal"
              min={0}
              max={100000}
              step="0.01"
              value={form.quote}
              onChange={(event) => update("quote", event.target.value)}
              aria-describedby="quote-input-hint"
              className={INPUT_CLASS}
              placeholder="Enter the quoted amount"
            />
            <span id="quote-input-hint" className="mt-1 block text-xs font-normal leading-5 text-ink-soft">
              Enter a non-negative amount in the selected currency. Do not convert it yourself.
            </span>
          </label>
        </div>
      </section>

      <div className="space-y-5">
        <section
          aria-labelledby="quote-result-title"
          aria-live="polite"
          aria-atomic="true"
          className="rounded-xl border border-line bg-canvas p-5 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <Wrench aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-primary-700" />
            <div className="min-w-0">
              <h2 id="quote-result-title" className="text-lg font-semibold text-ink">
                Quote comparison
              </h2>
              {!form.appliance || !form.fault ? (
                <p className="mt-2 text-sm leading-6 text-ink-soft">
                  Choose an appliance and fault category to see whether a suitable benchmark is available.
                </p>
              ) : !benchmark ? (
                <div className="mt-3 rounded-lg border border-line bg-canvas-muted p-4">
                  <h3 className="font-semibold text-ink">No reliable benchmark for this selection</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">
                    We do not have a comparable published range for this appliance, fault, and currency combination. We will not guess or convert prices from another market. Consider getting two local written quotes and asking whether each includes diagnosis, call-out, parts, labor, and tax.
                  </p>
                </div>
              ) : (
                <>
                  <p className="mt-3 text-sm font-medium text-ink">Guide range for {benchmark.market}</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">
                    {formatQuote(benchmark.low, benchmark.currency)}–{formatQuote(benchmark.high, benchmark.currency)}
                  </p>
                  {evaluation ? (
                    <div className={`mt-4 rounded-lg border-l-4 p-4 ${VERDICT_STYLES[evaluation.verdict].wrapper}`}>
                      <div className="flex items-start gap-2">
                        {evaluation.verdict === "red-flag" ? (
                          <AlertTriangle aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 ${VERDICT_STYLES[evaluation.verdict].icon}`} />
                        ) : (
                          <Info aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 ${VERDICT_STYLES[evaluation.verdict].icon}`} />
                        )}
                        <div>
                          <p className="font-bold">{evaluation.title}</p>
                          <p className="mt-1 text-sm leading-6">{evaluation.summary}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm leading-6 text-ink-soft">
                      Enter the quote to compare it with this guide. The source reports a typical range, not a guaranteed price.
                    </p>
                  )}

                  <div className="mt-4 rounded-lg border border-line bg-canvas-muted p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">What this range covers</p>
                    <p className="mt-2 text-sm leading-6 text-ink-soft">{benchmark.scopeNote}</p>
                    {benchmark.confidence === "limited" && (
                      <p className="mt-2 text-xs font-medium leading-5 text-ink">
                        Use as a cautious comparison: the source scope is limited or composed from separate guide costs.
                      </p>
                    )}
                  </div>

                  <p className="mt-3 text-sm leading-6 text-ink-soft">
                    Source: {benchmark.source.publisher}, {benchmark.source.published}.{" "}
                    {benchmark.sampleSize ? `Sample: ${benchmark.sampleSize} completed jobs. ` : ""}
                    <a
                      href={benchmark.source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1 font-medium text-primary-700 underline decoration-primary-300 underline-offset-2 hover:text-primary-900"
                    >
                      {benchmark.source.label}
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                    </a>
                  </p>
                </>
              )}

              {fixOrReplaceHref && (
                <Link
                  href={fixOrReplaceHref}
                  className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-action px-4 text-center text-sm font-semibold text-white hover:bg-action-hover sm:w-auto"
                >
                  Compare repair vs. replacement with this quote
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </section>

        <section aria-labelledby="technician-questions-title" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
          <h2 id="technician-questions-title" className="text-lg font-semibold text-ink">
            3 smart questions for your technician
          </h2>
          {form.fault ? (
            <ol className="mt-3 space-y-3 text-sm leading-6 text-ink-soft">
              {REPAIR_QUESTIONS[form.fault].map((question) => (
                <li key={question} className="flex gap-2">
                  <span aria-hidden="true" className="font-semibold text-primary-700">•</span>
                  <span>{question}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Choose a fault category to see three specific questions you can ask before approving the work.
            </p>
          )}
        </section>

        <p className="flex items-start gap-2 rounded-lg border border-safety-300 bg-safety-50 p-4 text-xs leading-5 text-ink-soft">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            The “Slightly High” and “Red Flag” cutoffs are simple prompts based on the top of a published guide, not statistical or legal findings. A high result is not proof of overcharging. Ask for a written breakdown and a second opinion when unsure.
          </span>
        </p>
      </div>
    </div>
  );
}
