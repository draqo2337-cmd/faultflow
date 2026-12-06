import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Camera,
  Clock3,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { SourceConstrainedHelper } from "@/components/search/SourceConstrainedHelper";
import { ApplianceIcon } from "@/components/home/ApplianceIcon";
import { applianceCategories } from "@/data/catalog";
import { APPLIANCE_DISPLAY, BRAND_DISPLAY, diagnosticTrees } from "@/data/trees";
import { getSiteMetrics } from "@/lib/metrics";
import { MIN_REPORTS_FOR_STATS } from "@/lib/diagnostics/stats";
import { triageIndex } from "@/lib/search/triage-index";

const QUICK_ACTIONS = [
  {
    href: "/emergency",
    title: "60-Second Emergency Mode",
    description: "Immediate safety steps for urgent hazards",
    icon: ShieldAlert,
    tone: "border-pro-300 bg-pro-50 text-pro-900 hover:bg-pro-100",
  },
  {
    href: "/tools/blink-counter",
    title: "Count LED blinks",
    description: "Decode a repeating indicator pattern",
    icon: Camera,
    tone: "border-line bg-canvas text-ink hover:border-primary-500 hover:bg-primary-50",
  },
  {
    href: "/tools/quote-check",
    title: "Review a repair quote",
    description: "Compare line items with repair benchmarks",
    icon: Calculator,
    tone: "border-line bg-canvas text-ink hover:border-primary-500 hover:bg-primary-50",
  },
];

const TRUST_POINTS = [
  { icon: ShieldCheck, title: "Safety gates first", body: "Hazard-specific stop points stay visible before risky checks." },
  { icon: BookOpen, title: "Cited, not guessed", body: "Guidance links to public manufacturer documents and names its limits." },
  { icon: Sparkles, title: "Community data stays honest", body: `Fix-rate percentages wait for ${MIN_REPORTS_FOR_STATS} valid reports.` },
];

export default function Home() {
  const metrics = getSiteMetrics();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6">
      <section aria-labelledby="hero-title" className="pt-7 sm:pt-10">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas-muted px-3 py-1.5 text-xs font-semibold text-primary-800">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-diy-700" />
            Free appliance guidance, grounded in real manuals
          </p>
          <h1 id="hero-title" className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            Fix appliances safely — backed by real manuals, never guesswork.
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-ink-soft sm:mt-4 sm:text-lg sm:leading-8">
            Pick the appliance, describe the symptom or code, and follow one clear step at a time. We show where a professional is needed and never disguise uncertainty as a diagnosis.
          </p>
        </div>

        <section aria-labelledby="appliance-picker-title" className="mt-6">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 id="appliance-picker-title" className="text-lg font-semibold text-ink sm:text-xl">What needs attention?</h2>
              <p className="mt-1 text-sm text-ink-soft">Choose an appliance to browse source-cited codes.</p>
            </div>
            <Link href="/diagnose" className="hidden min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-primary-700 hover:underline sm:inline-flex">
              All diagnostics <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            {applianceCategories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={`/error-codes?appliance=${category.slug}`}
                  className="group flex min-h-[104px] items-center gap-3 rounded-xl border border-line bg-canvas p-3 text-ink shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary-400 hover:bg-primary-50 hover:shadow-md focus-visible:outline-offset-4 sm:min-h-[116px] sm:flex-col sm:items-start sm:p-4"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-100 sm:h-14 sm:w-14">
                    <ApplianceIcon category={category.slug} className="h-10 w-10 sm:h-12 sm:w-12" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-5 sm:text-base">{category.label}</span>
                    <span className="mt-1 hidden text-xs leading-4 text-ink-soft sm:block">Browse guides <span aria-hidden="true">→</span></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-4" role="search" aria-label="Search appliance guidance">
          <SearchTrigger label="Search an error code, symptom, brand, or model…" />
          <p className="mt-1.5 text-xs text-ink-soft">Search opens the full guide finder; no account or sign-in required.</p>
        </div>

        <nav aria-label="Quick actions" className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {QUICK_ACTIONS.map((action) => (
            <Link key={action.href} href={action.href} className={`flex min-h-[72px] items-center gap-3 rounded-xl border p-3.5 transition-colors sm:min-h-[80px] sm:p-4 ${action.tone}`}>
              <action.icon aria-hidden="true" className="h-6 w-6 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{action.title}</span>
                <span className="mt-0.5 block text-xs leading-5 opacity-80">{action.description}</span>
              </span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
            </Link>
          ))}
        </nav>

        <ul aria-label="FaultFlow at a glance" className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-y border-line py-3 text-sm sm:grid-cols-4">
          <li><strong className="text-ink">{metrics.errorCodeEntries}</strong> <span className="text-ink-soft">code guides</span></li>
          <li><strong className="text-ink">{metrics.brandsListed}</strong> <span className="text-ink-soft">brands</span></li>
          <li><strong className="text-ink">Free & ad-free</strong></li>
          <li><strong className="text-ink">{metrics.linkedSources}</strong> <span className="text-ink-soft">cited tree references</span></li>
        </ul>
      </section>

      <div className="mt-7">
        <SourceConstrainedHelper index={triageIndex} />
      </div>

      <section aria-labelledby="seed-trees-title" className="mt-11 sm:mt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary-700">Guided, step by step</p>
            <h2 id="seed-trees-title" className="mt-1 text-2xl font-semibold tracking-tight text-ink">Start with a diagnostic tree</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft sm:text-base">Pick the fault that matches your machine. Safety gates and source notes stay with every path.</p>
          </div>
          <Link href="/diagnose" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline">
            All diagnostics <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>

        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {diagnosticTrees.map((tree) => (
            <li key={tree.id}>
              <Link
                href={`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`}
                className="group flex h-full min-h-[150px] flex-col rounded-xl border border-line bg-canvas p-4 transition-all hover:-translate-y-0.5 hover:border-primary-500 hover:shadow-md sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-xs font-medium text-primary-700 sm:text-sm">
                    {BRAND_DISPLAY[tree.brand] ?? tree.brand} · {APPLIANCE_DISPLAY[tree.applianceType]}
                  </span>
                  {tree.errorCode && (
                    <span className="shrink-0 rounded-full bg-primary-100 px-2.5 py-1 text-xs font-semibold text-primary-800">{tree.errorCode}</span>
                  )}
                </div>
                <h3 className="mt-3 line-clamp-1 font-semibold leading-6 text-ink">{tree.title}</h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-5 text-ink-soft">{tree.summary}</p>
                <div className="mt-3 flex min-h-11 items-center gap-2 border-t border-line pt-2.5 text-xs text-ink-soft">
                  <Clock3 aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>{tree.estimatedTimeMinutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{tree.difficulty}</span>
                  <span className="ml-auto inline-flex items-center gap-1 font-semibold text-primary-700">Open guide <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="calculator-title" className="mt-12 overflow-hidden rounded-2xl border border-line bg-canvas">
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700"><Calculator aria-hidden="true" className="h-4 w-4" />Repair decision tool</p>
            <h2 id="calculator-title" className="mt-2 text-2xl font-semibold tracking-tight text-ink">Is the repair worth it?</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-soft sm:text-base sm:leading-7">
              Compare a repair quote, the price of a new machine, and its age. FaultFlow weighs the next five years of repair and upkeep against replacing now — with assumptions shown, not hidden.
            </p>
            <Link href="/fix-or-replace" className="mt-5 inline-flex min-h-[52px] items-center gap-2 rounded-md bg-action px-5 font-semibold text-white transition-colors hover:bg-action-hover">
              Compare repair vs replace <ArrowRight aria-hidden="true" className="h-5 w-5" />
            </Link>
          </div>
          <div aria-hidden="true" className="rounded-xl border border-line bg-canvas-muted p-5">
            <p className="text-xs uppercase tracking-wide text-ink-soft">Example · 4-year-old washer</p>
            <div className="mt-4 space-y-4">
              <div><div className="flex justify-between text-sm text-ink"><span>Repair</span><span className="font-mono">$527</span></div><div className="mt-1 h-2.5 rounded-full bg-line"><div className="h-full w-[69%] rounded-full bg-diy-600" /></div></div>
              <div><div className="flex justify-between text-sm text-ink"><span>Replace</span><span className="font-mono">$760</span></div><div className="mt-1 h-2.5 rounded-full bg-line"><div className="h-full w-full rounded-full bg-pro-600" /></div></div>
            </div>
            <p className="mt-4 text-xs leading-5 text-ink-soft">Illustrative only — your numbers drive the result.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="how-title" className="mt-12">
        <h2 id="how-title" className="text-2xl font-semibold tracking-tight text-ink">How FaultFlow stays trustworthy</h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {TRUST_POINTS.map((item) => (
            <li key={item.title} className="rounded-xl border border-line bg-canvas p-5">
              <item.icon aria-hidden="true" className="h-6 w-6 text-primary-600" />
              <h3 className="mt-3 font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{item.body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-soft">
          <Link href="/how-it-works" className="font-semibold text-primary-700 hover:underline">Read the full methodology</Link> — including how source citations and technician sign-off are recorded.
        </p>
      </section>
    </main>
  );
}
