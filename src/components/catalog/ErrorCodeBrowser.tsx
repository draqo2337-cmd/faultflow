"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { Search, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { applianceCategories, brands } from "@/data/catalog";
import { findSymptomSynonym, normalizeErrorCode, normalizeSearchPhrase } from "@/lib/search/synonyms";
import { ZeroResultPaths } from "@/components/search/ZeroResultPaths";
import { ModelScopeBadge } from "@/components/catalog/ModelScopeBadge";
import type { ErrorCodeBrowserEntry } from "@/lib/catalog/error-code-browser";

interface Props {
  entries: readonly ErrorCodeBrowserEntry[];
  initialQuery?: string;
  initialAppliance?: string;
  initialBrand?: string;
  initialRegion?: string;
  initialSeverity?: string;
  initialHasTree?: string;
  initialSort?: string;
}
const PAGE_SIZE = 25;

function normalizeRelevanceText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function normalizedCodeValues(entry: ErrorCodeBrowserEntry): string[] {
  return [entry.code, ...entry.aliases].map(normalizeErrorCode);
}

export function ErrorCodeBrowser({ entries, initialQuery = "", initialAppliance = "all", initialBrand = "all", initialRegion = "all", initialSeverity = "all", initialHasTree = "all", initialSort = "relevance" }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [brand, setBrand] = useState(initialBrand);
  const [appliance, setAppliance] = useState(initialAppliance);
  const [region, setRegion] = useState(initialRegion);
  const [severity, setSeverity] = useState(initialSeverity);
  const [hasTree, setHasTree] = useState(["all", "yes", "no"].includes(initialHasTree) ? initialHasTree : "all");
  const [sort, setSort] = useState(["relevance", "code", "brand"].includes(initialSort) ? initialSort : "relevance");
  const [page, setPage] = useState(1);
  const deferredQuery = useDeferredValue(query);

  const matches = useMemo(() => {
    const q = deferredQuery.trim();
    const normalizedQuery = normalizeSearchPhrase(q);
    const compactQuery = normalizeErrorCode(q);
    const hasExactCodeMatch = q !== "" && entries.some((entry) => normalizedCodeValues(entry).includes(compactQuery));
    const synonym = findSymptomSynonym(q);
    return entries.filter((entry) => {
      if (brand !== "all" && entry.brand !== brand) return false;
      if (appliance !== "all" && entry.appliance !== appliance) return false;
      if (region !== "all" && entry.region !== region) return false;
      if (severity !== "all" && entry.severity !== severity) return false;
      if (hasTree === "yes" && !entry.hasLinkedTree) return false;
      if (hasTree === "no" && entry.hasLinkedTree) return false;
      if (hasExactCodeMatch) {
        return normalizedCodeValues(entry).includes(compactQuery);
      }
      if (synonym) {
        const targetCodes = new Set(synonym.codes.map(normalizeErrorCode));
        return normalizedCodeValues(entry).some((code) => targetCodes.has(code))
          || synonym.keywords.some((keyword) => entry.searchText.includes(normalizeSearchPhrase(keyword)));
      }
      if (!normalizedQuery) return true;
      return normalizedQuery.split(/\s+/).filter(Boolean).every((token) => entry.searchText.includes(token));
    });
  }, [entries, deferredQuery, brand, appliance, region, severity, hasTree]);

  const sortedMatches = useMemo(() => {
    const result = [...matches];
    if (sort === "code") {
      return result.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: "base" })
        || a.brand.localeCompare(b.brand));
    }
    if (sort === "brand") {
      return result.sort((a, b) => a.brandLabel.localeCompare(b.brandLabel)
        || a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: "base" }));
    }
    const normalizedQuery = normalizeRelevanceText(deferredQuery);
    if (!normalizedQuery) return result;
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    const rank = (entry: ErrorCodeBrowserEntry) => {
      const codeValues = [entry.code, ...entry.aliases].map(normalizeRelevanceText);
      const title = normalizeRelevanceText(entry.title);
      const brandLabel = normalizeRelevanceText(entry.brandLabel);
      if (codeValues.includes(normalizedQuery)) return 10000;
      if (codeValues.some((code) => code.startsWith(normalizedQuery))) return 5000;
      return tokens.reduce((score, token) => score + (codeValues.some((code) => code.includes(token)) ? 100
        : title.includes(token) ? 40
          : brandLabel.includes(token) ? 20
            : entry.searchText.includes(token) ? 10 : 0), 0);
    };
    return result.sort((a, b) => rank(b) - rank(a));
  }, [matches, sort, deferredQuery]);

  const pageCount = Math.max(1, Math.ceil(sortedMatches.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = sortedMatches.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  function update(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  return (
    <section aria-label="Error-code catalog" aria-busy={query !== deferredQuery}>
      <div className="grid gap-3 border-y border-line bg-canvas py-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search codes, brands, models, symptoms</span>
          <span className="flex min-h-11 items-center gap-2 rounded-md border border-line px-3">
            <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-soft" />
            <input value={query} onChange={(e) => update(setQuery, e.target.value)} placeholder="Code, brand, model, symptom…" className="min-w-0 flex-1 bg-transparent text-sm text-ink" />
          </span>
        </label>
        <label className="text-xs font-medium text-ink-soft">Brand
          <select value={brand} onChange={(e) => update(setBrand, e.target.value)} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-canvas px-2 text-sm text-ink">
            <option value="all">All brands</option>{brands.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-soft">Appliance
          <select value={appliance} onChange={(e) => update(setAppliance, e.target.value)} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-canvas px-2 text-sm text-ink">
            <option value="all">All appliances</option>{applianceCategories.map((item) => <option key={item.slug} value={item.slug}>{item.plural}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-soft">Region
          <select value={region} onChange={(e) => update(setRegion, e.target.value)} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-canvas px-2 text-sm text-ink">
            <option value="all">All regions</option>{["American", "Chinese", "Korean", "European"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-soft">Severity
          <select value={severity} onChange={(e) => update(setSeverity, e.target.value)} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-canvas px-2 text-sm text-ink">
            <option value="all">All severities</option><option value="diy">DIY checks</option><option value="caution">Caution</option><option value="pro_only">Professional only</option>
          </select>
        </label>
        <label className="text-xs font-medium text-ink-soft">Interactive tree
          <select value={hasTree} onChange={(e) => update(setHasTree, e.target.value)} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-canvas px-2 text-sm text-ink">
            <option value="all">Any availability</option><option value="yes">Tree available</option><option value="no">No tree linked</option>
          </select>
        </label>
        <label className="text-xs font-medium text-ink-soft">Sort by
          <select value={sort} onChange={(e) => update(setSort, e.target.value)} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-canvas px-2 text-sm text-ink">
            <option value="relevance">Most relevant</option><option value="code">Code A–Z</option><option value="brand">Brand A–Z</option>
          </select>
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft" aria-live="polite">
        <p>{sortedMatches.length} sourced {sortedMatches.length === 1 ? "entry" : "entries"}{deferredQuery ? ` matching “${deferredQuery}”` : ""}</p>
        {sortedMatches.length > PAGE_SIZE && <p>Page {safePage} of {pageCount}</p>}
      </div>

      {visible.length ? <ul className="mt-3 divide-y divide-line border-y border-line">
        {visible.map((entry) => <li key={entry.id}>
          <article className="grid min-w-0 gap-3 py-4 sm:px-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="font-mono text-sm font-bold text-primary-800">{entry.code}{entry.aliases?.length ? ` (also ${entry.aliases.join(", ")})` : ""}</p>
                <span className={`rounded-sm px-2 py-1 text-xs font-semibold ${entry.severity === "pro_only" ? "bg-pro-100 text-pro-900" : entry.severity === "caution" ? "bg-safety-100 text-safety-900" : "bg-diy-100 text-diy-900"}`}>{entry.severity.replace("_", " ")}</span>
              </div>
              <h2 className="mt-1 text-lg font-semibold text-ink">{entry.title}</h2>
              <p className="mt-1 text-sm text-ink-soft">{entry.brandLabel} · {entry.region} · {entry.appliance.replaceAll("-", " ")}</p>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-ink">{entry.plainEnglishMeaning}</p>
              <div className="mt-2"><ModelScopeBadge confidence={entry.modelScopeConfidence} /></div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 ps-8 text-sm lg:ps-0">
              <Link href={`/error-codes/${entry.brand}/${entry.slug}`} className="inline-flex min-h-11 items-center font-semibold text-primary-800 underline decoration-primary-300 underline-offset-4 hover:decoration-primary-800">Open code guide</Link>
              <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-ink-soft hover:text-primary-800 hover:underline">Manufacturer source <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" /></a>
            </div>
          </article>
        </li>)}
      </ul> : <div className="mt-4 border-y border-line bg-canvas py-6 sm:py-8"><div className="text-center"><h2 className="font-semibold text-ink">No matching codes</h2><p className="mt-2 text-sm text-ink-soft">Try another brand, category, code alias, model or symptom.</p></div><ZeroResultPaths /></div>}

      {pageCount > 1 && <nav aria-label="Error-code pages" className="mt-6 flex items-center justify-center gap-3">
        <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-line px-3 text-sm text-ink disabled:opacity-50"><ChevronLeft aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />Previous</button>
        <span className="text-sm text-ink-soft">{safePage} / {pageCount}</span>
        <button type="button" disabled={safePage >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-line px-3 text-sm text-ink disabled:opacity-50">Next<ChevronRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" /></button>
      </nav>}
    </section>
  );
}
