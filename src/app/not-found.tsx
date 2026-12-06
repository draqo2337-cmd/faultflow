"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Home, Wrench } from "lucide-react";
import { FlowyCharacter } from "@/components/mascot/FlowyCharacter";
import { FlowyTriageInput } from "@/components/mascot/FlowyTriageInput";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { diagnosticTrees } from "@/data/trees";
import { useI18n } from "@/lib/i18n/i18n-context";

function TangledWiresAndBolts() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 320 144" className="h-auto w-full max-w-sm text-cyan-700">
      <path d="M5 112c31-49 55 33 87-8s46-48 65-7 44 44 66 7 45-28 91 1" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      <path d="M18 130c31-29 38-9 58-26s39-15 55 2 36 30 58 0 50-17 65 1 35 18 53 7" fill="none" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
      <path d="M93 98c-16-17-6-34 11-33s18 17 3 22c-14 5-12 21 3 27M173 101c-15-15-7-34 10-32s17 18 3 23c-15 5-11 20 5 25" fill="none" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(40 76) rotate(-20)">
        <path d="M8 0h12v7l-3 3v14h-6V10L8 7Z" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
        <circle cx="14" cy="4" r="1.5" fill="#854d0e" />
      </g>
      <g transform="translate(257 88) rotate(18)">
        <path d="M8 0h12v7l-3 3v14h-6V10L8 7Z" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
        <circle cx="14" cy="4" r="1.5" fill="#854d0e" />
      </g>
      <circle cx="229" cy="119" r="5" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
      <path d="m226 119 6 0m-3-3v6" stroke="#334155" strokeWidth="1.5" />
      <circle cx="76" cy="119" r="4" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
      <path d="m73 119 6 0" stroke="#334155" strokeWidth="1.5" />
    </svg>
  );
}

export default function NotFound() {
  const { t } = useI18n();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <section className="overflow-hidden rounded-2xl border border-line bg-canvas shadow-sm">
        <div className="grid items-center gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_minmax(15rem,0.8fr)] sm:p-8">
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">{t("flowy.notFoundLabel")}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t("flowy.notFoundTitle")}</h1>
            <p className="mt-3 max-w-xl leading-7 text-ink-soft">{t("flowy.notFoundDescription")}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-action px-4 font-semibold text-white hover:bg-action-hover">
                <Home aria-hidden="true" className="h-4 w-4" /> {t("nav.home")}
              </Link>
              <Link href="/error-codes" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-canvas px-4 font-semibold text-ink hover:bg-canvas-muted">
                <BookOpen aria-hidden="true" className="h-4 w-4" /> {t("nav.errorCodes")}
              </Link>
              <Link href="/tools" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-canvas px-4 font-semibold text-ink hover:bg-canvas-muted">
                <Wrench aria-hidden="true" className="h-4 w-4" /> {t("nav.tools")}
              </Link>
            </div>
          </div>
          <div className="relative mx-auto flex w-full max-w-sm flex-col items-center justify-end" aria-hidden="true">
            <FlowyCharacter mood="surprised" prop="wrench" size="lg" decorative className="relative z-10" />
            <TangledWiresAndBolts />
          </div>
        </div>

        <div className="border-t border-line bg-canvas-muted/60 p-5 sm:p-8">
          <h2 className="text-lg font-semibold text-ink">{t("flowy.notFoundFindAnswer")}</h2>
          <div className="mt-2"><FlowyTriageInput /></div>
          <div className="mt-4 max-w-xl"><SearchTrigger label={t("flowy.notFoundSearch")} /></div>
        </div>
      </section>

      <details className="mt-6 rounded-xl border border-line bg-canvas p-4">
        <summary className="min-h-11 cursor-pointer font-semibold text-ink">{t("flowy.notFoundBrowse")}</summary>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {diagnosticTrees.map((tree) => (
            <li key={tree.id}>
              <Link href={`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`} className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink hover:border-primary-500 hover:bg-primary-50">
                <span>{tree.title}</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600 rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </main>
  );
}
