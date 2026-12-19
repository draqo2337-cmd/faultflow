"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, BookOpenCheck, Search, ShieldCheck } from "lucide-react";
import type { TriageResult } from "@/lib/search/triage-assistant";
import { getSourceCoverageAccessibleLabel, getSourceCoverageLabel, SOURCE_COVERAGE_EXPLANATION } from "@/lib/diagnostics/provenance";

const RISK_LABELS: Record<TriageResult["risks"][number], string> = {
  water: "Possible active water hazard",
  fire: "Possible smoke or fire hazard",
  gas: "Possible gas hazard",
  electrical: "Possible electrical hazard",
};

export function SourceConstrainedHelper() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<TriageResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const requestIdRef = useRef(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitted = query.trim();
    if (submitted.length < 3 || isLoading) return;

    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setLoadFailed(false);
    setResult(null);
    try {
      const [{ triageIndex }, { analyzeTriageQuery }] = await Promise.all([
        import("@/lib/search/triage-index"),
        import("@/lib/search/triage-assistant"),
      ]);
      if (requestId === requestIdRef.current) setResult(analyzeTriageQuery(submitted, triageIndex));
    } catch {
      if (requestId === requestIdRef.current) setLoadFailed(true);
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }

  return (
    <section aria-labelledby="source-helper-title" className="rounded-2xl border border-line bg-canvas p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
          <BookOpenCheck aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-primary-700">Source-constrained helper</p>
          <h2 id="source-helper-title" className="mt-1 text-xl font-semibold tracking-tight text-ink">An assistant that isn’t allowed to guess</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-soft">
            Describe the problem in your own words — our engine only answers from cited manuals and never guesses.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-5" aria-busy={isLoading}>
        <label htmlFor="triage-query" className="mb-2 block text-sm font-semibold text-ink">What is the appliance doing?</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="triage-query"
            name="query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="e.g. Samsung washer has water left and shows 5E"
            minLength={3}
            maxLength={240}
            aria-describedby="triage-query-feedback"
            autoComplete="off"
            className="min-h-[52px] min-w-0 flex-1 rounded-lg border border-line bg-canvas px-4 text-base text-ink placeholder:text-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          />
          <button type="submit" disabled={isLoading || query.trim().length < 3} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-lg bg-action px-5 font-semibold text-white transition-colors hover:bg-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-55">
            <Search aria-hidden="true" className="h-5 w-5" />{isLoading ? "Loading cited records…" : "Find sourced matches"}
          </button>
        </div>
        <p id="triage-query-feedback" role="status" aria-live="polite" className="mt-2 text-xs leading-5 text-ink-soft">
          {query.trim().length < 3 ? "Enter at least 3 characters to enable search. " : ""}
          No cloud AI or generated repair instructions. Matching runs against FaultFlow’s existing cited code and diagnostic records.
        </p>
        {loadFailed && <p role="alert" className="mt-2 text-sm text-pro-800">The cited records could not be loaded. Please try again.</p>}
      </form>

      {result && (
        <div className="mt-5 space-y-4" aria-live="polite">
          {result.risks.length > 0 && (
            <aside className="rounded-xl border-2 border-pro-600 bg-pro-50 p-4 text-pro-900" aria-label="Immediate safety check">
              <div className="flex items-start gap-3">
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-pro-700" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold">Safety first — check for immediate danger</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {result.risks.map((risk) => <li key={risk} className="rounded-full border border-pro-300 bg-canvas px-3 py-1 text-sm font-semibold">{RISK_LABELS[risk]}</li>)}
                  </ul>
                  <p className="mt-2 text-sm leading-5">Stop using the appliance and follow situation-specific safety steps before troubleshooting.</p>
                  <Link href="/emergency" className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-md bg-pro-action px-4 font-semibold text-white hover:bg-pro-action-hover">
                    Open 60-second Emergency Mode <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </aside>
          )}

          <div className="rounded-xl border border-line bg-canvas-muted p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Your description</p>
            <p className="mt-1 break-words font-medium text-ink">“{result.query}”</p>
            {(result.detected.brand || result.detected.appliance || result.detected.errorCodes.length > 0) && (
              <ul aria-label="Detected details" className="mt-3 flex flex-wrap gap-2">
                {result.detected.brand && <li className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-medium text-ink">{result.detected.brand.name}</li>}
                {result.detected.appliance && <li className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-medium text-ink">{result.detected.appliance.label}</li>}
                {result.detected.errorCodes.map((code) => <li key={code} className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-medium text-ink">Code {code}</li>)}
              </ul>
            )}
          </div>

          {result.tree && (
            <article className="rounded-xl border border-diy-300 bg-diy-50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-diy-950"><ShieldCheck aria-hidden="true" className="h-4 w-4" />Interactive diagnostic · <span title={SOURCE_COVERAGE_EXPLANATION} aria-label={getSourceCoverageAccessibleLabel({ checked: result.tree.checkedSourceCount ?? 0, total: result.tree.sourceCount ?? result.tree.sources.length })}>{getSourceCoverageLabel({ checked: result.tree.checkedSourceCount ?? 0, total: result.tree.sourceCount ?? result.tree.sources.length })}</span></div>
              <h3 className="mt-2 text-lg font-semibold leading-6 text-ink">{result.tree.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{result.tree.summary}</p>
              <Link href={result.tree.href} className="mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-action px-4 font-semibold text-white hover:bg-action-hover">
                Open guided diagnostic <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <div className="mt-4 border-t border-diy-300 pt-3">
                <h4 className="text-xs font-bold uppercase tracking-wide text-ink-soft">Cited tree sources</h4>
                <ul className="mt-2 space-y-2">
                  {result.tree.sources.map((source, index) => (
                    <li key={`${source.url}-${index}`}>
                      <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-primary-700 underline decoration-primary-300 underline-offset-2 hover:text-primary-900">
                        {source.title} <span className="text-ink-soft">({source.publisher})</span><ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          )}

          {result.codes.length > 0 && (
            <section aria-labelledby="triage-codes-title" className="space-y-3">
              <h3 id="triage-codes-title" className="font-semibold text-ink">Matching source-cited error codes</h3>
              {result.codes.map(({ entry, match }) => (
                <article key={entry.id} className="rounded-xl border border-line bg-canvas p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold text-ink">{entry.brandLabel} {entry.code}: {entry.title}</h4>
                    <span className="rounded-full bg-canvas-muted px-2.5 py-1 text-xs text-ink-soft">{match === "exact code" ? "Code match" : "Related symptom"}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">{entry.meaning}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                    <Link href={entry.href} className="inline-flex min-h-[44px] items-center font-semibold text-primary-700 underline underline-offset-2">View code guide</Link>
                    <a href={entry.source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center gap-1 font-medium text-primary-700 underline underline-offset-2">{entry.source.title} ({entry.source.publisher})<ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" /></a>
                  </div>
                </article>
              ))}
            </section>
          )}

          {result.abstained && (
            <aside className="rounded-xl border border-line bg-canvas p-4 sm:p-5">
              <h3 className="font-semibold text-ink">We won’t guess</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">We don’t have a verified source-backed match for this exact symptom yet — we won’t guess. Try adding the appliance brand, model, or exact display code, or use one of these existing resources.</p>
              <nav aria-label="Other helpful resources" className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                <Link href="/tools/blink-counter" className="inline-flex min-h-[44px] items-center font-semibold text-primary-700 underline underline-offset-2">Blink counter</Link>
                <Link href="/brands" className="inline-flex min-h-[44px] items-center font-semibold text-primary-700 underline underline-offset-2">Browse brands</Link>
                <Link href="/contact" className="inline-flex min-h-[44px] items-center font-semibold text-primary-700 underline underline-offset-2">Request a guide</Link>
              </nav>
            </aside>
          )}
        </div>
      )}
    </section>
  );
}
