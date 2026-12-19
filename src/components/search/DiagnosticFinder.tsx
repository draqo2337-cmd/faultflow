"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, FilterX, Search, ShieldCheck } from "lucide-react";
import { applianceCategories, brands, diagnosticAppliance } from "@/data/catalog";
import { filterTrees, type SearchableTree } from "@/lib/search/trees";
import { getSourceCoverageAccessibleLabel, getSourceCoverageLabel, SOURCE_COVERAGE_EXPLANATION } from "@/lib/diagnostics/provenance";

const DIFFICULTIES = [
  { value: "easy", label: "Easy" },
  { value: "moderate", label: "Moderate" },
  { value: "advanced", label: "Advanced" },
];

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium transition-colors ${
        active
          ? "border-primary-600 bg-primary-600 text-white"
          : "border-line bg-canvas text-ink-soft hover:border-primary-500 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Client-side search and faceted filtering over the published trees. The
 * registry is small and static, so filtering happens instantly in the browser
 * with no request round-trip.
 */
export function DiagnosticFinder({ trees }: { trees: readonly SearchableTree[] }) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("all");
  const [appliance, setAppliance] = useState("all");
  const [difficulty, setDifficulty] = useState("all");

  const facets = useMemo(() => ({
    brands: brands.map((item) => ({ value: item.slug, label: item.name })),
    appliances: applianceCategories.map((item) => ({ value: diagnosticAppliance(item.slug), label: item.label })),
  }), []);
  const results = useMemo(
    () => filterTrees(trees, { query, brand, appliance, difficulty }),
    [trees, query, brand, appliance, difficulty],
  );
  const hasFilters = query.trim() !== "" || brand !== "all" || appliance !== "all" || difficulty !== "all";

  function clearFilters(): void {
    setQuery("");
    setBrand("all");
    setAppliance("all");
    setDifficulty("all");
  }

  return (
    <section aria-labelledby={`${inputId}-title`} className="mt-8">
      <h2 id={`${inputId}-title`} className="sr-only">
        Find a diagnostic tree
      </h2>

      <label htmlFor={inputId} className="sr-only">
        Search diagnostics by error code, brand, or symptom
      </label>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by error code, brand, or symptom — e.g. E18, not draining"
          aria-describedby={`${inputId}-hint`}
          className="min-h-[56px] w-full rounded-xl border border-line bg-canvas pl-12 pr-4 text-ink shadow-sm placeholder:text-ink-soft hover:border-primary-300"
        />
      </div>
      <p id={`${inputId}-hint`} aria-live="polite" className="mt-2 text-xs leading-5 text-ink-soft">
        {query.trim().length > 0 && query.trim().length < 3
          ? "Keep typing for a more useful match. Results update as you type."
          : "Results update as you type; no empty search is submitted."}
      </p>

      <div className="mt-4 flex flex-col gap-3">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Filter by brand</legend>
          <FilterChip active={brand === "all"} onClick={() => setBrand("all")}>
            All brands
          </FilterChip>
          {facets.brands.map((option) => (
            <FilterChip key={option.value} active={brand === option.value} onClick={() => setBrand(option.value)}>
              {option.label}
            </FilterChip>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Filter by appliance</legend>
          <FilterChip active={appliance === "all"} onClick={() => setAppliance("all")}>
            All appliances
          </FilterChip>
          {facets.appliances.map((option) => (
            <FilterChip key={option.value} active={appliance === option.value} onClick={() => setAppliance(option.value)}>
              {option.label}
            </FilterChip>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Filter by difficulty</legend>
          <FilterChip active={difficulty === "all"} onClick={() => setDifficulty("all")}>
            Any difficulty
          </FilterChip>
          {DIFFICULTIES.map((option) => (
            <FilterChip key={option.value} active={difficulty === option.value} onClick={() => setDifficulty(option.value)}>
              {option.label}
            </FilterChip>
          ))}
        </fieldset>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p role="status" aria-live="polite" className="text-sm text-ink-soft">
          Showing <strong className="text-ink">{results.length}</strong> of {trees.length} diagnostic trees
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-2 text-sm font-medium text-primary-700 hover:bg-primary-50"
          >
            <FilterX aria-hidden="true" className="h-4 w-4" />
            Clear filters
          </button>
        )}
      </div>

      {results.length > 0 ? (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {results.map((tree) => (
            <li key={tree.id}>
              <Link
                href={tree.href}
                className="group flex h-full flex-col rounded-xl border border-line bg-canvas p-5 transition-colors hover:border-primary-500 hover:bg-primary-50"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-medium text-primary-700">
                    {tree.brandLabel} · {tree.applianceLabel}
                  </span>
                  {tree.errorCode && (
                    <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-800">
                      {tree.errorCode}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 line-clamp-1 font-semibold text-ink">{tree.title}</h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-5 text-ink-soft">{tree.summary}</p>
                <div className="mt-3 flex min-h-11 items-center justify-between gap-3 border-t border-line pt-2.5">
                  <span
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold ${tree.hasHumanReview ? "bg-diy-50 text-diy-800" : "bg-canvas-muted text-ink-soft"}`}
                    title={tree.hasHumanReview ? undefined : SOURCE_COVERAGE_EXPLANATION}
                    aria-label={tree.hasHumanReview ? undefined : getSourceCoverageAccessibleLabel({ checked: tree.checkedSourceCount ?? 0, total: tree.sourceCount ?? 0 })}
                  >
                    <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                    {tree.hasHumanReview ? "Field-Verified" : getSourceCoverageLabel({ checked: tree.checkedSourceCount ?? 0, total: tree.sourceCount ?? 0 })}
                  </span>
                  <span className="inline-flex min-h-10 items-center gap-1 font-semibold text-primary-700">
                    Open diagnostic <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-line bg-canvas-muted p-8 text-center">
          <p className="font-semibold text-ink">No published tree matches those filters.</p>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            Clear the filters to see all {trees.length} listed trees. Counts include cited source records already marked checked; Field-Verified is shown only when a named human review exists.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-primary-600 px-4 font-semibold text-white hover:bg-primary-500"
          >
            Show all diagnostics
          </button>
        </div>
      )}
    </section>
  );
}
