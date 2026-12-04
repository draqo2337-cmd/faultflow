import Link from "next/link";
import { ArrowRight, BookOpen, Calculator, Clock3, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { APPLIANCE_DISPLAY, BRAND_DISPLAY, diagnosticTrees } from "@/data/trees";
import { MIN_REPORTS_FOR_STATS } from "@/lib/diagnostics/stats";

const QUICK_SEARCHES = [
  { label: "Bosch E18", href: "/diagnose/bosch/washer/e18-not-draining" },
  { label: "LG UE", href: "/diagnose/lg/washer/ue-unbalanced-load" },
  { label: "Dishwasher not draining", href: "/diagnose/whirlpool/dishwasher/not-draining-clean-light-blinking" },
];

const STEPS = [
  {
    icon: ShieldCheck,
    title: "Safety gates first",
    body: "Every physical check is gated behind a mandatory checklist — power off, water off, and the right protective gear — enforced in both the UI and the diagnostic engine.",
  },
  {
    icon: BookOpen,
    title: "Evidence, not guesses",
    body: "Each step cites its manufacturer source and shows whether it is verified or still pending technical review. Unverified content is labelled, never presented as fact.",
  },
  {
    icon: Sparkles,
    title: "Honest community data",
    body: `Fix-rate percentages stay hidden until ${MIN_REPORTS_FOR_STATS} real reports exist, so a single lucky repair never looks like a trend.`,
  },
];

export default function Home() {
  const sourceCount = diagnosticTrees.reduce((total, tree) => total + tree.sources.length, 0);
  const verifiedSourceCount = diagnosticTrees.reduce(
    (total, tree) => total + tree.sources.filter((source) => source.verificationStatus === "verified").length,
    0,
  );
  const brandCount = new Set(diagnosticTrees.map((tree) => tree.brand)).size;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-4 sm:px-6">
      <section aria-labelledby="hero-title" className="relative overflow-hidden rounded-2xl border border-line bg-canvas-muted px-5 py-10 sm:px-10 sm:py-14">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-100 opacity-60 blur-3xl" />
        <div className="relative max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1 text-xs font-semibold text-primary-800">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-diy-700" />
            Source-verified appliance troubleshooting
          </p>
          <h1 id="hero-title" className="mt-5 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Diagnose the fault. Decide with confidence.
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-ink-soft">
            Interactive Yes/No troubleshooting for washing machines and dishwashers — with mandatory
            safety gates, transparent source citations, honest community fix data, and a Fix-vs-Replace
            calculator.
          </p>

          <div className="mt-6 max-w-xl">
            <SearchTrigger />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-ink-soft">Popular:</span>
            {QUICK_SEARCHES.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full border border-line bg-canvas px-3 py-1.5 text-ink-soft transition-colors hover:border-primary-500 hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/diagnose"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-md bg-action px-5 font-semibold text-white transition-colors hover:bg-action-hover"
            >
              <Wrench aria-hidden="true" className="h-5 w-5" />
              Browse diagnostics
              <ArrowRight aria-hidden="true" className="h-5 w-5" />
            </Link>
            <Link
              href="/fix-or-replace"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-md border border-line bg-canvas px-5 font-semibold text-ink transition-colors hover:border-primary-500 hover:bg-primary-50"
            >
              <Calculator aria-hidden="true" className="h-5 w-5 text-primary-700" />
              Fix or replace?
            </Link>
          </div>
        </div>
      </section>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Diagnostic trees", value: diagnosticTrees.length },
          { label: "Brands covered", value: brandCount },
          { label: "Cited sources", value: `${verifiedSourceCount}/${sourceCount}` },
          { label: "Reports to unlock a fix rate", value: MIN_REPORTS_FOR_STATS },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-line bg-canvas px-4 py-3">
            <dt className="text-xs leading-5 text-ink-soft">{stat.label}</dt>
            <dd className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="seed-trees-title" className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="seed-trees-title" className="text-2xl font-semibold tracking-tight text-ink">
              Start with a diagnostic tree
            </h2>
            <p className="mt-2 text-ink-soft">Pick the fault that matches your machine and work through one focused step at a time.</p>
          </div>
          <Link href="/diagnose" className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline">
            All diagnostics <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>

        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {diagnosticTrees.map((tree) => (
            <li key={tree.id}>
              <Link
                href={`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`}
                className="group flex h-full flex-col rounded-xl border border-line bg-canvas p-5 transition-all hover:-translate-y-0.5 hover:border-primary-500 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-primary-700">
                    {BRAND_DISPLAY[tree.brand] ?? tree.brand} · {APPLIANCE_DISPLAY[tree.applianceType]}
                  </span>
                  {tree.errorCode && (
                    <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-800">
                      {tree.errorCode}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-semibold leading-6 text-ink">{tree.title}</h3>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-ink-soft">{tree.summary}</p>
                <div className="mt-4 flex items-center gap-3 border-t border-line pt-3 text-xs text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 aria-hidden="true" className="h-4 w-4" />
                    {tree.estimatedTimeMinutes} min
                  </span>
                  <span className="capitalize">{tree.difficulty}</span>
                  <ArrowRight aria-hidden="true" className="ml-auto h-4 w-4 text-primary-600 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="calculator-title" className="mt-12 overflow-hidden rounded-2xl border border-line bg-canvas">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700">
              <Calculator aria-hidden="true" className="h-4 w-4" />
              New: Fix-vs-Replace calculator
            </p>
            <h2 id="calculator-title" className="mt-2 text-2xl font-semibold tracking-tight text-ink">
              Is the repair worth it?
            </h2>
            <p className="mt-3 max-w-xl leading-7 text-ink-soft">
              Put in the repair quote, the price of a new machine, and its age. FaultFlow compares the
              next five years of repair and upkeep against replacing now — with the assumptions shown,
              not hidden.
            </p>
            <Link
              href="/fix-or-replace"
              className="mt-5 inline-flex min-h-[52px] items-center gap-2 rounded-md bg-action px-5 font-semibold text-white transition-colors hover:bg-action-hover"
            >
              Compare repair vs replace
              <ArrowRight aria-hidden="true" className="h-5 w-5" />
            </Link>
          </div>
          <div aria-hidden="true" className="rounded-xl border border-line bg-canvas-muted p-5">
            <p className="text-xs uppercase tracking-wide text-ink-soft">Example · 4-year-old washer</p>
            <div className="mt-4 space-y-4">
              <div>
                <div className="flex justify-between text-sm text-ink"><span>Repair</span><span className="font-mono">$527</span></div>
                <div className="mt-1 h-2.5 rounded-full bg-line"><div className="h-full w-[69%] rounded-full bg-diy-600" /></div>
              </div>
              <div>
                <div className="flex justify-between text-sm text-ink"><span>Replace</span><span className="font-mono">$760</span></div>
                <div className="mt-1 h-2.5 rounded-full bg-line"><div className="h-full w-full rounded-full bg-pro-600" /></div>
              </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-ink-soft">Illustrative only — your numbers drive the result.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="how-title" className="mt-12">
        <h2 id="how-title" className="text-2xl font-semibold tracking-tight text-ink">
          How FaultFlow stays trustworthy
        </h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.title} className="rounded-xl border border-line bg-canvas p-5">
              <step.icon aria-hidden="true" className="h-6 w-6 text-primary-600" />
              <h3 className="mt-3 font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-soft">
          <Link href="/how-it-works" className="font-semibold text-primary-700 hover:underline">
            Read the full methodology
          </Link>{" "}
          — including what is still pending human review.
        </p>
      </section>
    </div>
  );
}
