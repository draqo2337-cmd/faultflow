"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, ShieldAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { analyzeTriageQuery, type TriageResult } from "@/lib/search/triage-assistant";
import { triageIndex } from "@/lib/search/triage-index";

function SourceLink({ source }: { source: { title: string; publisher: string; url: string } }) {
  const { t } = useI18n();
  return (
    <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-primary-700 underline decoration-primary-300 underline-offset-2 hover:text-primary-900">
      {t("flowy.sourceLink", { publisher: source.publisher, title: source.title })}
      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" />
    </a>
  );
}

function TriageResults({ result }: { result: TriageResult }) {
  const { t } = useI18n();
  return (
    <div className="mt-4 space-y-3" data-testid="flowy-triage-results">
      {result.risks.length > 0 && (
        <div role="alert" className="rounded-lg border border-safety-500 bg-safety-50 p-3 text-start text-sm text-safety-900">
          <p className="flex items-start gap-2 font-semibold">
            <ShieldAlert aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
            {t("flowy.hazard")}
          </p>
          <Link href="/emergency" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-md bg-safety-action px-3 font-semibold text-white hover:bg-safety-action-hover">
            {t("flowy.openEmergency")} <ArrowUpRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>
      )}

      {result.risks.length === 0 && (
        <>
          {result.tree && (
            <article className="rounded-lg border border-line bg-canvas p-3 text-start">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">{t("flowy.interactiveDiagnostic")}</p>
              <Link href={result.tree.href} className="mt-1 block font-semibold text-ink underline decoration-primary-300 underline-offset-2 hover:text-primary-700">
                {result.tree.brandLabel} · {result.tree.title}
              </Link>
              <p className="mt-1 text-sm leading-5 text-ink-soft">{result.tree.summary}</p>
              <div className="mt-2 flex flex-col items-start">
                {result.tree.sources.slice(0, 2).map((source) => <SourceLink key={source.url} source={source} />)}
              </div>
            </article>
          )}

          {result.codes.map(({ entry, match }) => (
            <article key={entry.id} className="rounded-lg border border-line bg-canvas p-3 text-start">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{match}</p>
              <Link href={entry.href} className="mt-1 block font-semibold text-ink underline decoration-primary-300 underline-offset-2 hover:text-primary-700">
                {entry.brandLabel} · {entry.code} — {entry.title}
              </Link>
              <p className="mt-1 text-sm leading-5 text-ink-soft">{entry.meaning}</p>
              <div className="mt-2"><SourceLink source={entry.source} /></div>
            </article>
          ))}

          {result.abstained && (
            <p className="rounded-lg border border-line bg-canvas-muted p-3 text-sm leading-6 text-ink-soft">
              {t("flowy.abstain")}
            </p>
          )}
        </>
      )}
    </div>
  );
}

export function FlowyTriageInput({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const inputId = useId();
  const resultsId = useId();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<TriageResult | null>(null);
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const normalizedQuery = query.trim();
    if (normalizedQuery.length < 3) {
      setResult(null);
      setMessage(t("flowy.tooShort"));
      return;
    }
    setMessage("");
    setResult(analyzeTriageQuery(normalizedQuery, triageIndex));
  }

  return (
    <section className={className} aria-label={t("flowy.triageSection")}>
      <p className="text-sm leading-6 text-ink-soft">{t("flowy.prompt")}</p>
      <form className="mt-2 flex flex-col gap-2 sm:flex-row" onSubmit={submit}>
        <label htmlFor={inputId} className="sr-only">{t("flowy.inputLabel")}</label>
        <input
          id={inputId}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={240}
          minLength={3}
          required
          aria-describedby={message ? `${inputId}-message` : undefined}
          aria-controls={resultsId}
          placeholder={t("flowy.placeholder")}
          className="min-h-12 min-w-0 flex-1 rounded-md border border-line bg-canvas px-3 text-start text-ink placeholder:text-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        />
        <button type="submit" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-action px-4 font-semibold text-white hover:bg-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
          <Search aria-hidden="true" className="h-4 w-4" />
          {t("flowy.findMatches")}
        </button>
      </form>
      {message && <p id={`${inputId}-message`} role="alert" className="mt-2 text-sm text-pro-800">{message}</p>}
      <div id={resultsId} aria-live="polite" aria-atomic="false">
        {result && <TriageResults result={result} />}
      </div>
    </section>
  );
}
