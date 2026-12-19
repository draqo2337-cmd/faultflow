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

const QUICK_ACTIONS = [
  {
    href: "/tools/blink-counter",
    titleKey: "home.blinkTitle",
    descriptionKey: "home.blinkDescription",
    icon: Camera,
  },
  {
    href: "/tools/quote-check",
    titleKey: "home.quoteTitle",
    descriptionKey: "home.quoteDescription",
    icon: Calculator,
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
    <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
      <header className="grid gap-7 border-b border-line py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.82fr)] lg:items-center lg:gap-12 lg:py-14">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary-800">
            <TranslatedText id="home.badge" />
          </p>
          <h1 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            <TranslatedText id="home.title" />
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
            <TranslatedText id="home.intro" />
          </p>
          <Link
            href="/diagnose"
            className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-800 underline decoration-primary-300 underline-offset-4 hover:decoration-primary-800"
          >
            <TranslatedText id="home.allDiagnostics" />
            <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="min-w-0 border border-line bg-canvas p-4 sm:p-5">
          <div role="search" aria-label="Search appliance guidance">
            <p className="mb-2 text-sm font-semibold text-ink">
              <TranslatedText id="home.searchLabel" />
            </p>
            <SearchTrigger labelKey="home.searchPlaceholder" />
            <p className="mt-2 text-xs leading-5 text-ink-soft">
              <TranslatedText id="home.searchHint" />
            </p>
          </div>
          <nav aria-label="Quick actions" className="mt-4 border-t border-line">
            <ul className="divide-y divide-line">
              {QUICK_ACTIONS.map((action) => (
                <li key={action.href}>
                  <Link
                    href={action.href}
                    className="group flex min-h-[64px] items-center gap-3 py-3 text-ink hover:text-primary-800 focus-visible:outline-offset-2"
                  >
                    <action.icon aria-hidden="true" className="h-5 w-5 shrink-0 text-primary-700" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        <TranslatedText id={action.titleKey as MessageKey} />
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-ink-soft">
                        <TranslatedText id={action.descriptionKey as MessageKey} />
                      </span>
                    </span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-700 rtl:rotate-180" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <section aria-labelledby="appliance-picker-title" className="mt-8 sm:mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="appliance-picker-title" className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              <TranslatedText id="home.chooseAppliance" />
            </h2>
            <p className="mt-1 text-sm leading-6 text-ink-soft">
              <TranslatedText id="home.chooseHint" />
            </p>
          </div>
          <Link href="/error-codes" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary-800 hover:underline">
            <TranslatedText id="nav.errorCodes" />
            <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>
        <ul className="mt-4 grid grid-cols-2 border-y border-line sm:grid-cols-4">
          {applianceCategories.map((category) => (
            <li key={category.slug} className="min-w-0 border-b border-line last:border-b-0 sm:nth-[n+5]:border-b-0 sm:border-e sm:last:border-e-0">
              <Link
                href={`/error-codes?appliance=${category.slug}`}
                className="group flex min-h-[84px] min-w-0 items-center gap-3 px-2 py-3 text-ink transition-colors hover:bg-canvas-muted focus-visible:outline-offset-[-2px] sm:min-h-[96px] sm:px-3"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center text-primary-800 sm:h-12 sm:w-12">
                  <ApplianceIcon category={category.slug} className="h-10 w-10 sm:h-11 sm:w-11" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-5 sm:text-base">
                    <TranslatedText id={CATEGORY_MESSAGE_KEYS[category.slug]} />
                  </span>
                  <span className="mt-1 hidden text-xs text-ink-soft sm:block">
                    <TranslatedText id="home.browseGuides" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <aside className="mt-7 flex flex-col gap-3 border-y border-pro-300 bg-pro-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-start gap-3">
          <ShieldAlert aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-pro-800" />
          <div>
            <h2 className="font-semibold text-pro-900">
              <TranslatedText id="home.emergencyTitle" />
            </h2>
            <p className="mt-0.5 text-sm leading-5 text-pro-900">
              <TranslatedText id="home.emergencyDescription" />
            </p>
          </div>
        </div>
        <Link
          href="/emergency"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start font-semibold text-pro-900 underline decoration-pro-300 underline-offset-4 hover:decoration-pro-900 sm:self-center"
        >
          <TranslatedText id="home.emergencyTitle" />
          <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </aside>

      <ul aria-label="FaultFlow at a glance" className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-y border-line py-4 text-sm sm:grid-cols-4 sm:gap-5">
        <li><strong className="text-ink">{metrics.errorCodeEntries}</strong> <span className="text-ink-soft"><TranslatedText id="home.metricCodes" /></span></li>
        <li><strong className="text-ink">{metrics.brandsListed}</strong> <span className="text-ink-soft"><TranslatedText id="home.metricBrands" /></span></li>
        <li><strong className="text-ink"><TranslatedText id="home.metricFree" /></strong></li>
        <li><strong className="text-ink">{metrics.linkedSources}</strong> <span className="text-ink-soft"><TranslatedText id="home.metricSources" /></span></li>
      </ul>

      <section className="mt-8" aria-label="Source-constrained appliance helper">
        <SourceConstrainedHelper />
      </section>

      <section aria-labelledby="seed-trees-title" className="mt-12 sm:mt-14">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-primary-800"><TranslatedText id="home.guided" /></p>
            <h2 id="seed-trees-title" className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              <TranslatedText id="home.startTree" />
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft sm:text-base">
              <TranslatedText id="home.treeIntro" />
            </p>
          </div>
          <Link href="/diagnose" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-800 hover:underline">
            <TranslatedText id="home.allDiagnostics" />
            <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </header>

        <ul className="divide-y divide-line border-b border-line">
          {diagnosticTrees.map((tree) => (
            <li key={tree.id}>
              <Link
                href={`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`}
                className="group grid min-w-0 gap-2 py-4 text-ink hover:bg-canvas-muted sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-3"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-primary-800 sm:text-sm">
                    <span>{BRAND_DISPLAY[tree.brand] ?? tree.brand}</span>
                    <span aria-hidden="true">·</span>
                    <span>{APPLIANCE_DISPLAY[tree.applianceType]}</span>
                    {tree.errorCode && <span className="font-mono font-semibold">{tree.errorCode}</span>}
                  </span>
                  <span className="mt-1 block font-semibold leading-6">{tree.title}</span>
                  <span className="mt-1 block text-sm leading-6 text-ink-soft">{tree.summary}</span>
                </span>
                <span className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-800 sm:justify-self-end">
                  <Clock3 aria-hidden="true" className="h-4 w-4" />
                  <span>{tree.estimatedTimeMinutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{tree.difficulty}</span>
                  <ArrowRight aria-hidden="true" className="ms-1 h-4 w-4 rtl:rotate-180" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="calculator-title" className="mt-12 grid gap-4 border-y border-line py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:py-8">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary-800">
            <Calculator aria-hidden="true" className="h-4 w-4" />
            <TranslatedText id="home.repairDecision" />
          </p>
          <h2 id="calculator-title" className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            <TranslatedText id="home.repairDecisionTitle" />
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            Compare the repair quote, replacement price, and appliance age. The tool weighs repair and upkeep over five years against replacing now, with its assumptions shown.
          </p>
        </div>
        <Link href="/fix-or-replace" className="inline-flex min-h-11 items-center gap-2 justify-self-start rounded-md bg-action px-4 text-sm font-semibold text-white transition-colors hover:bg-action-hover sm:justify-self-end">
          <TranslatedText id="home.compareRepair" />
          <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </section>

      <section aria-labelledby="how-title" className="mt-12 grid gap-6 lg:grid-cols-[minmax(13rem,0.72fr)_minmax(0,1.28fr)] lg:gap-12">
        <div>
          <h2 id="how-title" className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            <TranslatedText id="home.trustTitle" />
          </h2>
          <Link href="/how-it-works" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-800 hover:underline">
            <TranslatedText id="home.methodology" />
            <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>
        <ul className="divide-y divide-line border-y border-line">
          {TRUST_POINTS.map((item) => (
            <li key={item.titleKey} className="grid gap-2 py-4 sm:grid-cols-[minmax(11rem,0.65fr)_minmax(0,1.35fr)] sm:gap-5">
              <h3 className="flex items-center gap-2 font-semibold text-ink">
                <item.icon aria-hidden="true" className="h-5 w-5 shrink-0 text-primary-700" />
                <TranslatedText id={item.titleKey as MessageKey} />
              </h3>
              <p className="text-sm leading-6 text-ink-soft">
                <TranslatedText id={item.bodyKey as MessageKey} values={{ count: MIN_REPORTS_FOR_STATS }} />
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
