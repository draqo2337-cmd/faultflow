"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { applianceCategories, brandBySlug, brands } from "@/data/catalog";
import { findSymptomSynonym, normalizeErrorCode, normalizeSearchPhrase } from "@/lib/search/synonyms";
import { ZeroResultPaths } from "@/components/search/ZeroResultPaths";
import { ModelScopeBadge } from "@/components/catalog/ModelScopeBadge";
import type { ErrorCodeEntry } from "@/types/catalog";

interface Props {
  entries: readonly ErrorCodeEntry[];
  initialQuery?: string;
  initialAppliance?: string;
  initialBrand?: string;
  initialRegion?: string;
  initialSeverity?: string;
  initialHasTree?: string;
  initialSort?: string;
}
const PAGE_SIZE = 25;

export function ErrorCodeBrowser({ entries, initialQuery = "", initialAppliance = "all", initialBrand = "all", initialRegion = "all", initialSeverity = "all", initialHasTree = "all", initialSort = "relevance" }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [brand, setBrand] = useState(initialBrand);
  const [appliance, setAppliance] = useState(initialAppliance);
  const [region, setRegion] = useState(initialRegion);
  const [severity, setSeverity] = useState(initialSeverity);
  const [hasTree, setHasTree] = useState(["all", "yes", "no"].includes(initialHasTree) ? initialHasTree : "all");
  const [sort, setSort] = useState(["relevance", "code", "brand"].includes(initialSort) ? initialSort : "relevance");
  const [page, setPage] = useState(1);

  const matches = useMemo(() => {
    const q = query.trim();
    const normalizedQuery = normalizeSearchPhrase(q);
    const compactQuery = normalizeErrorCode(q);
    const hasExactCodeMatch = q !== "" && entries.some((entry) =>
      [entry.code, ...(entry.aliases ?? [])].some((code) => normalizeErrorCode(code) === compactQuery),
    );
    const synonym = findSymptomSynonym(q);
    return entries.filter((entry) => {
      if (brand !== "all" && entry.brand !== brand) return false;
      if (appliance !== "all" && entry.appliance !== appliance) return false;
      if (region !== "all" && entry.region !== region) return false;
      if (severity !== "all" && entry.severity !== severity) return false;
      if (hasTree === "yes" && !entry.linkedTreeSlug) return false;
      if (hasTree === "no" && entry.linkedTreeSlug) return false;
      if (hasExactCodeMatch) {
        return [entry.code, ...(entry.aliases ?? [])].some((code) => normalizeErrorCode(code) === compactQuery);
      }
      const brandName = brandBySlug(entry.brand)?.name ?? entry.brand;
      const searchable = normalizeSearchPhrase([entry.code, ...(entry.aliases ?? []), entry.title, entry.plainEnglishMeaning, brandName, entry.brand,
        entry.region, entry.appliance, ...entry.models, ...entry.likelyCauses, ...entry.safeQuickChecks,
        entry.modelScopeNote].join(" "));
      if (synonym) {
        const targetCodes = new Set(synonym.codes.map(normalizeErrorCode));
        return [entry.code, ...(entry.aliases ?? [])].some((code) => targetCodes.has(normalizeErrorCode(code)))
          || synonym.keywords.some((keyword) => searchable.includes(normalizeSearchPhrase(keyword)));
      }
      if (!normalizedQuery) return true;
      return normalizedQuery.split(/\s+/).filter(Boolean).every((token) => searchable.includes(token));
    });
  }, [entries, query, brand, appliance, region, severity, hasTree]);

  const sortedMatches = useMemo(() => {
    const result = [...matches];
    if (sort === "code") {
      return result.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: "base" })
        || a.brand.localeCompare(b.brand));
    }
    if (sort === "brand") {
      return result.sort((a, b) => (brandBySlug(a.brand)?.name ?? a.brand).localeCompare(brandBySlug(b.brand)?.name ?? b.brand)
        || a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: "base" }));
    }
    const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const normalizedQuery = normalize(query);
    if (!normalizedQuery) return result;
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    const rank = (entry: ErrorCodeEntry) => {
      const codeValues = [entry.code, ...(entry.aliases ?? [])].map(normalize);
      if (codeValues.includes(normalizedQuery)) return 10000;
      if (codeValues.some((code) => code.startsWith(normalizedQuery))) return 5000;
      const brandName = brandBySlug(entry.brand)?.name ?? entry.brand;
      const title = normalize(entry.title);
      const meaning = normalize([entry.plainEnglishMeaning, ...entry.likelyCauses, ...entry.safeQuickChecks].join(" "));
      return tokens.reduce((score, token) => score + (codeValues.some((code) => code.includes(token)) ? 100
        : title.includes(token) ? 40
          : normalize(brandName).includes(token) ? 20
            : meaning.includes(token) ? 10 : 0), 0);
    };
    return result.sort((a, b) => rank(b) - rank(a));
  }, [matches, sort, query]);

  const pageCount = Math.max(1, Math.ceil(sortedMatches.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = sortedMatches.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  function update(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  return (
    <section aria-label="Error-code catalog">
      <div className="grid gap-3 rounded-xl border border-line bg-canvas p-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <p>{sortedMatches.length} sourced {sortedMatches.length === 1 ? "entry" : "entries"}{query ? ` matching “${query}”` : ""}</p>
        {sortedMatches.length > PAGE_SIZE && <p>Page {safePage} of {pageCount}</p>}
      </div>

      {visible.length ? <ul className="mt-3 grid gap-3 lg:grid-cols-2">
        {visible.map((entry) => <li key={entry.id}>
          <article className="h-full rounded-xl border border-line bg-canvas p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><p className="font-mono text-sm font-bold text-primary-700">{entry.code}{entry.aliases?.length ? ` (also ${entry.aliases.join(", ")})` : ""}</p><h2 className="mt-1 line-clamp-1 text-lg font-semibold text-ink">{entry.title}</h2></div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${entry.severity === "pro_only" ? "bg-pro-100 text-pro-900" : entry.severity === "caution" ? "bg-safety-100 text-safety-900" : "bg-diy-100 text-diy-900"}`}>{entry.severity.replace("_", " ")}</span>
            </div>
            <p className="mt-3 text-sm text-ink-soft">{brandBySlug(entry.brand)?.name ?? entry.brand} · {entry.region} · {entry.appliance.replaceAll("-", " ")}</p>
            <p className="mt-3 line-clamp-2 text-sm leading-6 text-ink">{entry.plainEnglishMeaning}</p>
            <div className="mt-3"><ModelScopeBadge confidence={entry.modelScopeConfidence} /></div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link href={`/error-codes/${entry.brand}/${entry.slug}`} className="inline-flex min-h-11 items-center rounded-md bg-action px-3 text-sm font-semibold text-white hover:bg-action-hover">Open code guide</Link>
              <a href={entry.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm text-primary-700 hover:underline">Manufacturer source <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" /></a>
            </div>
          </article>
        </li>)}
      </ul> : <div className="mt-4 rounded-xl border border-line bg-canvas p-6 sm:p-8"><div className="text-center"><h2 className="font-semibold text-ink">No matching codes</h2><p className="mt-2 text-sm text-ink-soft">Try another brand, category, code alias, model or symptom.</p></div><ZeroResultPaths /></div>}

      {pageCount > 1 && <nav aria-label="Error-code pages" className="mt-6 flex items-center justify-center gap-3">
        <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-line px-3 text-sm text-ink disabled:opacity-50"><ChevronLeft aria-hidden="true" className="h-4 w-4" />Previous</button>
        <span className="text-sm text-ink-soft">{safePage} / {pageCount}</span>
        <button type="button" disabled={safePage >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-line px-3 text-sm text-ink disabled:opacity-50">Next<ChevronRight aria-hidden="true" className="h-4 w-4" /></button>
      </nav>}
    </section>
  );
}
