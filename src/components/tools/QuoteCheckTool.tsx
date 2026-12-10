"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Copy, ExternalLink, Info, Plus, Trash2, Wrench } from "lucide-react";
import { RepairCostWidget } from "@/components/tools/RepairCostWidget";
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
import {
  analyzeQuoteLineItems,
  buildNegotiationScript,
  filterQuoteCodeOptions,
} from "@/lib/tools/quote-shield";
import type { QuoteCodeOption } from "@/lib/tools/quote-shield";
import { APPLIANCE_CATEGORIES, type CatalogAppliance } from "@/types/catalog";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useFlowyOptional } from "@/components/mascot/FlowyProvider";
import { trackGoogleAdsEvent } from "@/lib/analytics/google-ads";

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

interface QuoteLineItemInput {
  id: number;
  description: string;
  amount: string;
}

const INITIAL_FORM: QuoteForm = {
  appliance: "",
  fault: "",
  currency: "USD",
  quote: "",
};

export const FLOWY_QUOTE_REACTION_DEBOUNCE_MS = 300;

export function QuoteCheckTool() {
  const { locale, t } = useI18n();
  const triggerQuoteReaction = useFlowyOptional()?.triggerQuoteReaction;
  const { market, marketReady, marketVersion } = useMarket();
  const [form, setForm] = useState<QuoteForm>(INITIAL_FORM);
  const [entryMode, setEntryMode] = useState<"total" | "itemized">("total");
  const [lineItems, setLineItems] = useState<QuoteLineItemInput[]>([]);
  const [newItemDescription, setNewItemDescription] = useState("");
  const [newItemAmount, setNewItemAmount] = useState("");
  const [lineItemError, setLineItemError] = useState("");
  const [codeSearch, setCodeSearch] = useState("");
  const [selectedCodeId, setSelectedCodeId] = useState("");
  const [quoteCodeOptions, setQuoteCodeOptions] = useState<readonly QuoteCodeOption[]>([]);
  const [codeOptionsLoaded, setCodeOptionsLoaded] = useState(false);
  const [codeOptionsLoading, setCodeOptionsLoading] = useState(false);
  const [codeOptionsFailed, setCodeOptionsFailed] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const nextLineItemId = useRef(1);
  const quoteSubmissionSequence = useRef(0);
  const codeOptionsLoadRef = useRef<Promise<readonly QuoteCodeOption[]> | null>(null);
  const filteredCodeOptions = useMemo(
    () => filterQuoteCodeOptions(quoteCodeOptions, codeSearch).slice(0, 30),
    [quoteCodeOptions, codeSearch],
  );
  const selectedCode = quoteCodeOptions.find((option) => option.id === selectedCodeId);
  const pickerCodeOptions = useMemo(() => {
    if (!selectedCode || filteredCodeOptions.some((option) => option.id === selectedCode.id)) return filteredCodeOptions;
    return [selectedCode, ...filteredCodeOptions].slice(0, 30);
  }, [filteredCodeOptions, selectedCode]);
  const [currencyNotice, setCurrencyNotice] = useState("");
  const [diagnosticContext, setDiagnosticContext] = useState({ brand: "", code: "" });
  const [sourceCurrency, setSourceCurrency] = useState<RepairCurrency | null>(null);
  const quoteValue = parseQuoteAmount(form.quote);
  const parsedLineItemAmounts = lineItems.map((item) => parseQuoteAmount(item.amount));
  const itemizedItemsValid = lineItems.every((item) => item.description.trim().length > 0 && item.description.trim().length <= 120);
  const itemizedTotal = lineItems.length > 0 && itemizedItemsValid && parsedLineItemAmounts.every((amount) => amount !== undefined && amount <= 100_000)
    ? Math.round(parsedLineItemAmounts.reduce<number>((total, amount) => total + (amount ?? 0), 0) * 100) / 100
    : undefined;
  const comparisonQuoteValue = entryMode === "itemized" ? itemizedTotal : quoteValue;
  const mismatchAnalysis = useMemo(
    () => analyzeQuoteLineItems(selectedCode, entryMode === "itemized" ? lineItems : []),
    [selectedCode, entryMode, lineItems],
  );
  const negotiationItems = entryMode === "itemized"
    ? lineItems.flatMap((item) => {
      const amount = parseQuoteAmount(item.amount);
      return amount === undefined ? [] : [{ description: item.description, amount }];
    })
    : [];
  const negotiationScript = comparisonQuoteValue === undefined
    ? ""
    : buildNegotiationScript(selectedCode, negotiationItems, form.currency, comparisonQuoteValue);

  const benchmark = useMemo(
    () => form.appliance && form.fault
      ? findRepairBenchmark(form.appliance, form.fault, form.currency)
      : undefined,
    [form.appliance, form.fault, form.currency],
  );

  const evaluation = useMemo(
    () => (benchmark && comparisonQuoteValue !== undefined ? evaluateRepairQuote(comparisonQuoteValue, benchmark) : undefined),
    [benchmark, comparisonQuoteValue],
  );
  const verdict = evaluation?.verdict;
  const lastReactedVerdict = useRef<QuoteVerdict | undefined>(undefined);

  useEffect(() => {
    if (!verdict || !triggerQuoteReaction) return;
    const timer = window.setTimeout(() => {
      if (lastReactedVerdict.current === verdict) return;
      lastReactedVerdict.current = verdict;
      const mappedVerdict = verdict === "red-flag"
        ? "red_flag"
        : verdict === "slightly-high"
          ? "high"
          : "fair";
      triggerQuoteReaction(mappedVerdict);
    }, FLOWY_QUOTE_REACTION_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [triggerQuoteReaction, verdict]);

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
        setLineItems([]);
        setNewItemDescription("");
        setNewItemAmount("");
        setLineItemError("");
        setCurrencyNotice("Market changed. Currency follows your market; previous quote amounts were cleared and not converted.");
      }
    });
    return () => { cancelled = true; };
  }, [market, marketReady, marketVersion, sourceCurrency]);

  function update<K extends keyof QuoteForm>(key: K, value: QuoteForm[K]): void {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function submitQuoteCheck(): void {
    if (!form.appliance || !form.fault || comparisonQuoteValue === undefined) return;
    quoteSubmissionSequence.current += 1;
    trackGoogleAdsEvent("quote_check_submitted", String(quoteSubmissionSequence.current));
  }

  function changeCurrency(currency: RepairCurrency): void {
    setForm((previous) => ({ ...previous, currency, quote: "" }));
    setLineItems([]);
    setNewItemDescription("");
    setNewItemAmount("");
    setLineItemError("");
    setCurrencyNotice("Currency changed. Re-enter your quote and line items in the new currency; amounts are not converted.");
  }

  function addLineItem(): void {
    const description = newItemDescription.trim();
    const amount = parseQuoteAmount(newItemAmount);
    if (!description || description.length > 120) {
      setLineItemError("Enter a line-item description between 1 and 120 characters.");
      return;
    }
    if (amount === undefined || amount > 100_000) {
      setLineItemError("Enter a line-item amount from 0 to 100,000 in the selected currency.");
      return;
    }
    setLineItems((previous) => [...previous, { id: nextLineItemId.current++, description, amount: String(amount) }]);
    setNewItemDescription("");
    setNewItemAmount("");
    setLineItemError("");
    setCopyStatus("");
  }

  function updateLineItem(id: number, key: "description" | "amount", value: string): void {
    setLineItems((previous) => previous.map((item) => item.id === id ? { ...item, [key]: value } : item));
    setCopyStatus("");
  }

  function removeLineItem(id: number): void {
    setLineItems((previous) => previous.filter((item) => item.id !== id));
    setCopyStatus("");
  }

  async function copyNegotiationScript(): Promise<void> {
    if (!negotiationScript) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText(negotiationScript);
      setCopyStatus("Negotiation script copied.");
    } catch {
      setCopyStatus("Copy is unavailable in this browser. Select the script text and copy it manually.");
    }
  }

  const fixOrReplaceHref = comparisonQuoteValue !== undefined
    ? buildFixOrReplaceHref(comparisonQuoteValue, form.currency)
    : undefined;

  function loadQuoteCodeOptions(): void {
    if (codeOptionsLoaded || codeOptionsLoading || codeOptionsLoadRef.current) return;
    setCodeOptionsLoading(true);
    codeOptionsLoadRef.current = import("@/lib/tools/quote-code-picker")
      .then(({ buildQuoteCodeOptions }) => {
        const options = buildQuoteCodeOptions();
        setQuoteCodeOptions(options);
        setCodeOptionsLoaded(true);
        setCodeOptionsFailed(false);
        return options;
      })
      .catch(() => {
        codeOptionsLoadRef.current = null;
        setCodeOptionsFailed(true);
        return [];
      })
      .finally(() => setCodeOptionsLoading(false));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)] lg:items-start">
      <section
        aria-labelledby="quote-form-title"
        className="rounded-xl border border-line bg-canvas p-5 sm:p-6"
      >
        <h2 id="quote-form-title" className="text-lg font-semibold text-ink">
          {t("tools.ui.quoteDetails")}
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
            {t("tools.applianceType")}
            <select
              id="quote-appliance"
              value={form.appliance}
              onChange={(event) => update("appliance", event.target.value as CatalogAppliance | "")}
              className={INPUT_CLASS}
            >
              <option value="">{t("tools.ui.chooseAppliance")}</option>
              {applianceCategories.map((appliance) => (
                <option key={appliance.slug} value={appliance.slug}>{appliance.label}</option>
              ))}
            </select>
          </label>

          <label htmlFor="quote-fault" className="block text-sm font-medium text-ink">
            {t("tools.ui.faultCategory")}
            <select
              id="quote-fault"
              value={form.fault}
              onChange={(event) => update("fault", event.target.value as RepairFaultCategory | "")}
              className={INPUT_CLASS}
            >
              <option value="">{t("tools.ui.chooseFault")}</option>
              {REPAIR_FAULTS.map((fault) => (
                <option key={fault.id} value={fault.id}>{fault.label}</option>
              ))}
            </select>
          </label>

          <label htmlFor="quote-currency" className="block text-sm font-medium text-ink">
            {t("tools.ui.currency")}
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

          <section aria-labelledby="quote-code-title" className="rounded-xl border border-line bg-canvas-muted p-4">
            <h3 id="quote-code-title" className="font-semibold text-ink">{t("tools.ui.optionalCodeCheck")}</h3>
            <p className="mt-1 text-xs leading-5 text-ink-soft">Select a cited code guide. A code is context, not proof that a particular part has failed.</p>
            <label htmlFor="quote-code-search" className="mt-3 block text-sm font-medium text-ink">
              {t("tools.ui.searchBrandCode")}
              <input
                id="quote-code-search"
                type="search"
                value={codeSearch}
                onFocus={loadQuoteCodeOptions}
                onChange={(event) => setCodeSearch(event.target.value)}
                placeholder="For example, Bosch E18 or LG dryer d80"
                className={INPUT_CLASS}
              />
            </label>
            <label htmlFor="quote-code-select" className="mt-3 block text-sm font-medium text-ink">
              {t("tools.ui.citedCodeGuide")}
              <select
                id="quote-code-select"
                value={selectedCodeId}
                onFocus={loadQuoteCodeOptions}
                onChange={(event) => { setSelectedCodeId(event.target.value); setCopyStatus(""); }}
                className={INPUT_CLASS}
              >
                <option value="">{t("tools.ui.noCodeSelected")}</option>
                {pickerCodeOptions.map((option) => {
                  const applianceLabel = applianceCategories.find((item) => item.slug === option.appliance)?.label ?? option.appliance;
                  return <option key={option.id} value={option.id}>{option.brandLabel} {option.code} · {applianceLabel} — {option.title}</option>;
                })}
              </select>
            </label>
            <p role="status" aria-live="polite" className="mt-2 text-xs leading-5 text-ink-soft">
              {!codeOptionsLoaded
                ? codeOptionsLoading
                  ? "Loading source-backed code guides…"
                  : codeOptionsFailed
                    ? "Code guides could not be loaded. Focus the search field to retry."
                    : "Focus the search field to load source-backed code guides."
                : filteredCodeOptions.length === 0
                ? "No cited codes match this search. Try a shorter brand or code query."
                : filteredCodeOptions.length === 30
                  ? "Showing up to 30 sourced matches; refine the search to find a specific code."
                  : `${filteredCodeOptions.length} source-backed code guide${filteredCodeOptions.length === 1 ? "" : "s"} available.`}
            </p>
            {selectedCode && (
              <div className="mt-3 rounded-lg border border-line bg-canvas p-3">
                <p className="text-sm font-semibold text-ink">{selectedCode.brandLabel} {selectedCode.code}: {selectedCode.title}</p>
                {locale !== "en" && <p className="mt-2 text-xs leading-5 text-ink-soft">{t("technical.sourceLanguageNote")}</p>}
                <p className="mt-1 text-sm leading-6 text-ink-soft">{selectedCode.meaning}</p>
                <p className="mt-2 text-xs leading-5 text-ink-soft">This guide does not establish which part has failed or prove the quoted repair is wrong.</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <Link href={selectedCode.href} className="inline-flex min-h-[44px] items-center font-semibold text-primary-700 underline underline-offset-2">Open FaultFlow guide</Link>
                  {selectedCode.sources.slice(0, 3).map((source) => (
                    <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-primary-700 underline underline-offset-2">{source.publisher} source</a>
                  ))}
                </div>
              </div>
            )}
          </section>

          <div role="group" aria-label={t("tools.ui.quoteEntryMethod")} className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-canvas-muted p-2">
            <button type="button" aria-pressed={entryMode === "total"} onClick={() => setEntryMode("total")} className={`min-h-[48px] rounded-lg px-3 text-sm font-semibold ${entryMode === "total" ? "bg-action text-white" : "text-ink hover:bg-canvas"}`}>
              {t("tools.ui.enterTotal")}
            </button>
            <button type="button" aria-pressed={entryMode === "itemized"} onClick={() => setEntryMode("itemized")} className={`min-h-[48px] rounded-lg px-3 text-sm font-semibold ${entryMode === "itemized" ? "bg-action text-white" : "text-ink hover:bg-canvas"}`}>
              {t("tools.ui.itemizeQuote")}
            </button>
          </div>

          {entryMode === "total" ? (
            <label htmlFor="technician-quote" className="block text-sm font-medium text-ink">
              {t("tools.ui.technicianQuoteTotal", { currency: form.currency })}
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
          ) : (
            <section aria-labelledby="quote-line-items-title" className="rounded-xl border border-line bg-canvas-muted p-4">
              <h3 id="quote-line-items-title" className="font-semibold text-ink">{t("tools.ui.quoteLineItems")}</h3>
              <p className="mt-1 text-xs leading-5 text-ink-soft">Add the written items exactly as shown. The total below is the sum of your entries in {form.currency}.</p>
              <form onSubmit={(event) => { event.preventDefault(); addLineItem(); }} className="mt-3 space-y-3">
                <label htmlFor="new-quote-line-description" className="block text-sm font-medium text-ink">
                  {t("tools.ui.lineDescription")}
                  <input id="new-quote-line-description" type="text" maxLength={120} value={newItemDescription} onChange={(event) => setNewItemDescription(event.target.value)} className={INPUT_CLASS} placeholder="For example, Drain pump" />
                </label>
                <div className="flex items-end gap-2">
                  <label htmlFor="new-quote-line-amount" className="block min-w-0 flex-1 text-sm font-medium text-ink">
                    Amount ({form.currency})
                    <input id="new-quote-line-amount" type="number" inputMode="decimal" min={0} max={100000} step="0.01" value={newItemAmount} onChange={(event) => setNewItemAmount(event.target.value)} className={INPUT_CLASS} placeholder="0.00" />
                  </label>
                  <button type="submit" className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-md bg-action px-3 font-semibold text-white hover:bg-action-hover">
                    <Plus aria-hidden="true" className="h-4 w-4" /><span className="sr-only sm:not-sr-only">{t("tools.ui.addItem")}</span>
                  </button>
                </div>
              </form>
              {lineItemError && <p role="alert" className="mt-3 text-sm leading-5 text-safety-900">{lineItemError}</p>}
              {lineItems.length > 0 && (
                <ul aria-label="Quote line items" className="mt-4 space-y-3">
                  {lineItems.map((item, index) => (
                    <li key={item.id} className="rounded-lg border border-line bg-canvas p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Item {index + 1}</p>
                        <button type="button" onClick={() => removeLineItem(item.id)} aria-label={`Remove ${item.description || `item ${index + 1}`}`} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-pro-700 hover:bg-pro-50">
                          <Trash2 aria-hidden="true" className="h-4 w-4" />
                        </button>
                      </div>
                      <label htmlFor={`quote-line-description-${item.id}`} className="mt-1 block text-sm font-medium text-ink">
                        Description
                        <input id={`quote-line-description-${item.id}`} type="text" maxLength={120} value={item.description} onChange={(event) => updateLineItem(item.id, "description", event.target.value)} className={INPUT_CLASS} />
                      </label>
                      <label htmlFor={`quote-line-amount-${item.id}`} className="mt-3 block text-sm font-medium text-ink">
                        Amount ({form.currency})
                        <input id={`quote-line-amount-${item.id}`} type="number" inputMode="decimal" min={0} max={100000} step="0.01" value={item.amount} onChange={(event) => updateLineItem(item.id, "amount", event.target.value)} className={INPUT_CLASS} />
                      </label>
                    </li>
                  ))}
                </ul>
              )}
              <p role="status" aria-live="polite" className="mt-4 rounded-lg border border-line bg-canvas p-3 text-sm font-semibold text-ink">
                {itemizedTotal === undefined
                  ? "Add at least one item with a description and a valid amount to calculate the total."
                  : `Itemized total: ${formatQuote(itemizedTotal, form.currency)}`}
              </p>
            </section>
          )}
        </div>
        <button
          type="button"
          onClick={submitQuoteCheck}
          disabled={!form.appliance || !form.fault || comparisonQuoteValue === undefined}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 disabled:cursor-not-allowed disabled:opacity-55"
        >
          {t("tools.ui.submitQuote")}
        </button>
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
                {t("tools.ui.quoteComparison")}
              </h2>
              {!form.appliance || !form.fault ? (
                <p className="mt-2 text-sm leading-6 text-ink-soft">
                  Choose an appliance and fault category to see whether a suitable benchmark is available.
                </p>
              ) : !benchmark ? (
                <div className="mt-3 rounded-lg border border-line bg-canvas-muted p-4">
                  <h3 className="font-semibold text-ink">{t("tools.ui.noBenchmark")}</h3>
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
                      {entryMode === "itemized"
                        ? "Add one or more valid line items to compare their total with this guide. The source reports a typical range, not a guaranteed price."
                        : "Enter the quote to compare it with this guide. The source reports a typical range, not a guaranteed price."}
                    </p>
                  )}

                  <div className="mt-4 rounded-lg border border-line bg-canvas-muted p-4">
                    {locale !== "en" && <p className="mb-2 text-xs leading-5 text-ink-soft">{t("technical.sourceLanguageNote")}</p>}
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

        {form.appliance && form.fault && (
          <RepairCostWidget
            idPrefix="quote-repair-cost"
            appliance={form.appliance}
            faultCategory={form.fault}
            brand={selectedCode?.appliance === form.appliance ? selectedCode.brand : undefined}
            errorCode={selectedCode?.appliance === form.appliance ? selectedCode.code : undefined}
          />
        )}

        {entryMode === "itemized" && lineItems.length > 0 && (
          <section aria-labelledby="quote-mismatch-title" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
            <h2 id="quote-mismatch-title" className="text-lg font-semibold text-ink">Code-vs-quote cross-check</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">These are narrow prompts based on the selected cited guide, not a diagnosis or a finding that the technician is wrong.</p>
            <p role="status" className={`mt-3 rounded-lg border p-3 text-sm leading-6 ${mismatchAnalysis.flags.length > 0 ? "border-safety-500 bg-safety-50 text-safety-900" : "border-line bg-canvas-muted text-ink-soft"}`}>
              {mismatchAnalysis.message}
            </p>
            {mismatchAnalysis.flags.length > 0 && (
              <ul className="mt-3 space-y-3">
                {mismatchAnalysis.flags.map((flag, index) => (
                  <li key={`${flag.description}-${index}`} role="alert" className="rounded-lg border-l-4 border-safety-600 bg-safety-50 p-4 text-sm leading-6 text-safety-900">
                    <strong>Ask about “{flag.description}”:</strong> {flag.message}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {negotiationScript && (
          <section aria-labelledby="negotiation-script-title" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
            <h2 id="negotiation-script-title" className="text-lg font-semibold text-ink">{t("tools.ui.negotiationScript")}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">A polite request for the written, model-specific reasoning behind the estimate—not an accusation or diagnosis.</p>
            <label htmlFor="negotiation-script" className="sr-only">{t("tools.ui.negotiationScriptLabel")}</label>
            <textarea id="negotiation-script" aria-label={t("tools.ui.negotiationScriptLabel")} readOnly rows={10} value={negotiationScript} className={`${INPUT_CLASS} resize-y py-3 text-sm leading-6`} />
            <button type="button" onClick={copyNegotiationScript} className="mt-3 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-action px-4 font-semibold text-white hover:bg-action-hover">
              <Copy aria-hidden="true" className="h-4 w-4" />{t("tools.ui.copyScript")}
            </button>
            <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-ink-soft">{copyStatus}</p>
          </section>
        )}

        <section aria-labelledby="technician-questions-title" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
          <h2 id="technician-questions-title" className="text-lg font-semibold text-ink">
            {t("tools.ui.smartQuestions")}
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
