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
import { TranslatedText } from "@/lib/i18n/i18n-context";
import type { MessageKey } from "@/lib/i18n/messages/en";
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
    titleKey: "home.emergencyTitle",
    descriptionKey: "home.emergencyDescription",
    icon: ShieldAlert,
    tone: "border-pro-300 bg-pro-50 text-pro-900 hover:bg-pro-100",
  },
  {
    href: "/tools/blink-counter",
    titleKey: "home.blinkTitle",
    descriptionKey: "home.blinkDescription",
    icon: Camera,
    tone: "border-line bg-canvas text-ink hover:border-primary-500 hover:bg-primary-50",
  },
  {
    href: "/tools/quote-check",
    titleKey: "home.quoteTitle",
    descriptionKey: "home.quoteDescription",
    icon: Calculator,
    tone: "border-line bg-canvas text-ink hover:border-primary-500 hover:bg-primary-50",
  },
];

const TRUST_POINTS = [
  { icon: ShieldCheck, titleKey: "home.trustSafety", bodyKey: "home.trustSafetyBody" },
  { icon: BookOpen, titleKey: "home.trustSources", bodyKey: "home.trustSourcesBody" },
  { icon: Sparkles, titleKey: "home.trustCommunity", bodyKey: "home.trustCommunityBody" },
];

const CATEGORY_MESSAGE_KEYS: Record<(typeof applianceCategories)[number]["slug"], MessageKey> = {
  "washing-machine": "home.category.washingMachine",
  dishwasher: "home.category.dishwasher",
  refrigerator: "home.category.refrigerator",
  dryer: "home.category.dryer",
  "oven-range": "home.category.ovenRange",
  microwave: "home.category.microwave",
  "air-conditioner": "home.category.airConditioner",
  "small-appliances": "home.category.smallAppliances",
};

export default function Home() {
  const metrics = getSiteMetrics();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6">
      <section aria-labelledby="hero-title" className="pt-7 sm:pt-10">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas-muted px-3 py-1.5 text-xs font-semibold text-primary-800">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-diy-700" />
            <TranslatedText id="home.badge" />
          </p>
          <h1 id="hero-title" className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            <TranslatedText id="home.title" />
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-ink-soft sm:mt-4 sm:text-lg sm:leading-8">
            <TranslatedText id="home.intro" />
          </p>
        </div>

        <section aria-labelledby="appliance-picker-title" className="mt-6">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 id="appliance-picker-title" className="text-lg font-semibold text-ink sm:text-xl"><TranslatedText id="home.chooseAppliance" /></h2>
              <p className="mt-1 text-sm text-ink-soft"><TranslatedText id="home.chooseHint" /></p>
            </div>
            <Link href="/diagnose" className="hidden min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-primary-700 hover:underline sm:inline-flex">
              <TranslatedText id="home.allDiagnostics" /> <ArrowRight aria-hidden="true" className="h-4 w-4" />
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
                    <span className="block text-sm font-semibold leading-5 sm:text-base"><TranslatedText id={CATEGORY_MESSAGE_KEYS[category.slug]} /></span>
                    <span className="mt-1 hidden text-xs leading-4 text-ink-soft sm:block"><TranslatedText id="home.browseGuides" /> <span aria-hidden="true">→</span></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-4" role="search" aria-label="Search appliance guidance">
          <SearchTrigger labelKey="home.searchPlaceholder" />
          <p className="mt-1.5 text-xs text-ink-soft"><TranslatedText id="home.searchHint" /></p>
        </div>

        <nav aria-label="Quick actions" className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {QUICK_ACTIONS.map((action) => (
            <Link key={action.href} href={action.href} className={`flex min-h-[72px] items-center gap-3 rounded-xl border p-3.5 transition-colors sm:min-h-[80px] sm:p-4 ${action.tone}`}>
              <action.icon aria-hidden="true" className="h-6 w-6 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold"><TranslatedText id={action.titleKey as MessageKey} /></span>
                <span className="mt-0.5 block text-xs leading-5 opacity-80"><TranslatedText id={action.descriptionKey as MessageKey} /></span>
              </span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
            </Link>
          ))}
        </nav>

        <ul aria-label="FaultFlow at a glance" className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-y border-line py-3 text-sm sm:grid-cols-4">
          <li><strong className="text-ink">{metrics.errorCodeEntries}</strong> <span className="text-ink-soft"><TranslatedText id="home.metricCodes" /></span></li>
          <li><strong className="text-ink">{metrics.brandsListed}</strong> <span className="text-ink-soft"><TranslatedText id="home.metricBrands" /></span></li>
          <li><strong className="text-ink"><TranslatedText id="home.metricFree" /></strong></li>
          <li><strong className="text-ink">{metrics.linkedSources}</strong> <span className="text-ink-soft"><TranslatedText id="home.metricSources" /></span></li>
        </ul>
      </section>

      <div className="mt-7">
        <SourceConstrainedHelper index={triageIndex} />
      </div>

      <section aria-labelledby="seed-trees-title" className="mt-11 sm:mt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary-700"><TranslatedText id="home.guided" /></p>
            <h2 id="seed-trees-title" className="mt-1 text-2xl font-semibold tracking-tight text-ink"><TranslatedText id="home.startTree" /></h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft sm:text-base"><TranslatedText id="home.treeIntro" /></p>
          </div>
          <Link href="/diagnose" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline">
            <TranslatedText id="home.allDiagnostics" /> <ArrowRight aria-hidden="true" className="h-4 w-4" />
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
                  <span className="ms-auto inline-flex items-center gap-1 font-semibold text-primary-700"><TranslatedText id="home.openGuide" /> <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" /></span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="calculator-title" className="mt-12 overflow-hidden rounded-2xl border border-line bg-canvas">
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700"><Calculator aria-hidden="true" className="h-4 w-4" /><TranslatedText id="home.repairDecision" /></p>
            <h2 id="calculator-title" className="mt-2 text-2xl font-semibold tracking-tight text-ink"><TranslatedText id="home.repairDecisionTitle" /></h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-soft sm:text-base sm:leading-7">
              Compare a repair quote, the price of a new machine, and its age. FaultFlow weighs the next five years of repair and upkeep against replacing now — with assumptions shown, not hidden.
            </p>
            <Link href="/fix-or-replace" className="mt-5 inline-flex min-h-[52px] items-center gap-2 rounded-md bg-action px-5 font-semibold text-white transition-colors hover:bg-action-hover">
              <TranslatedText id="home.compareRepair" /> <ArrowRight aria-hidden="true" className="h-5 w-5" />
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
        <h2 id="how-title" className="text-2xl font-semibold tracking-tight text-ink"><TranslatedText id="home.trustTitle" /></h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {TRUST_POINTS.map((item) => (
            <li key={item.titleKey} className="rounded-xl border border-line bg-canvas p-5">
              <item.icon aria-hidden="true" className="h-6 w-6 text-primary-600" />
              <h3 className="mt-3 font-semibold text-ink"><TranslatedText id={item.titleKey as MessageKey} /></h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft"><TranslatedText id={item.bodyKey as MessageKey} values={{ count: MIN_REPORTS_FOR_STATS }} /></p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-soft">
          <Link href="/how-it-works" className="font-semibold text-primary-700 hover:underline"><TranslatedText id="home.methodology" /></Link>
        </p>
      </section>
    </main>
  );
}
