import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, ChevronRight, Info } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { FixOrReplaceCalculator } from "@/components/tools/FixOrReplaceCalculator";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Fix or replace? Appliance cost calculator",
  description:
    "Compare the next five years of repairing an appliance with the cost of replacing it now. Transparent assumptions, no sign-up, and clear repair-versus-replace guidance.",
  alternates: { canonical: "/fix-or-replace" },
  openGraph: {
    title: "Fix or replace? Appliance cost calculator | FaultFlow",
    description: "Compare five years of repairs with the cost of a new washing machine or dishwasher.",
    url: "/fix-or-replace",
  },
};

const RULES_OF_THUMB = [
  {
    title: "The 50% rule",
    body: "If a repair costs more than half the price of a comparable new appliance, replacement usually deserves serious thought — especially on a machine past two-thirds of its expected life.",
  },
  {
    title: "Age and reliability",
    body: "Older machines tend to fail again sooner. A cheap repair on a 12-year-old washer can still be the start of a run of repairs, which is why the estimate includes an annual upkeep budget that grows with age.",
  },
  {
    title: "Efficiency counts",
    body: "A modern washer or dishwasher can use meaningfully less water and electricity. If you know your tariff, include the monthly saving so the comparison reflects running costs, not just the sticker price.",
  },
];

export default function FixOrReplacePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Fix or replace?", path: "/fix-or-replace" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "FaultFlow Fix-vs-Replace Calculator",
          url: absoluteUrl("/fix-or-replace"),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="hover:text-primary-700">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Fix or replace?</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
          <Calculator aria-hidden="true" className="h-4 w-4" />
          Planning tool
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Repair it, or replace it?
        </h1>
        <p className="mt-3 leading-7 text-ink-soft">
          Enter the repair quote, the price of a like-for-like replacement, and the appliance&rsquo;s
          age. The calculator compares the likely spend over the next five years and explains the
          reasoning — so you can decide with numbers instead of guesswork.
        </p>
      </header>

      <div className="mt-8">
        <Suspense
          fallback={
            <div className="rounded-xl border border-line bg-canvas-muted p-10 text-center text-ink-soft">
              Loading the calculator…
            </div>
          }
        >
          <FixOrReplaceCalculator />
        </Suspense>
      </div>

      <section aria-labelledby="rules-title" className="mt-12">
        <h2 id="rules-title" className="text-2xl font-semibold tracking-tight text-ink">
          Rules of thumb worth knowing
        </h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {RULES_OF_THUMB.map((rule) => (
            <li key={rule.title} className="rounded-xl border border-line bg-canvas p-5">
              <h3 className="font-semibold text-ink">{rule.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{rule.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-8 flex items-start gap-2 rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">
        <Info aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-safety-700" />
        <span>
          This calculator is a planning aid, not financial advice or a price promise. It cannot see
          local parts prices, warranty terms, or the true condition of your machine. For gas,
          refrigerant, or mains-voltage faults, always use a licensed technician — and compare their
          quote before authorising work.{" "}
          <Link href="/diagnose" className="font-semibold text-primary-700 hover:underline">
            Start with a diagnosis first
          </Link>
          .
        </span>
      </p>
    </div>
  );
}
