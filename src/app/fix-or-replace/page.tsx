import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, ChevronRight, Info } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { FixOrReplaceCalculator } from "@/components/tools/FixOrReplaceCalculator";
import { FixOrReplaceNoScriptFallback } from "@/components/tools/FixOrReplaceNoScriptFallback";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "Fix or replace? Appliance cost calculator",
  description:
    "Compare repair and replacement costs for washers, dishwashers, fridges, dryers, ovens, microwaves, air conditioners, and small appliances using your own prices.",
  alternates: { canonical: "/fix-or-replace" },
  ...socialMetadata({
    path: "/fix-or-replace",
    title: "Fix or replace? Appliance cost calculator | FaultFlow",
    description: "Compare your repair quote and replacement price for eight appliance categories, with assumptions and safety notes shown alongside the result.",
    imagePath: "/fix-or-replace/opengraph-image",
  }),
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

const APPLIANCE_GUIDANCE = [
  { label: "Washing machine", text: "Include the repair quote, delivery, installation, and removal of the old washer. Stop if water is near electrical equipment." },
  { label: "Dishwasher", text: "Compare the written repair total with a like-for-like installed replacement; ask whether leak testing and call-out are included." },
  { label: "Refrigerator & freezer", text: "Factor food-storage needs and urgency into the decision. Sealed-system or refrigerant work belongs with qualified service." },
  { label: "Clothes dryer", text: "Include venting and installation costs. Keep the accessible lint filter clean, and do not use a dryer with a blocked or unsafe vent." },
  { label: "Oven, stove & range", text: "Compare model-matched parts and installation. Gas work and internal electrical repairs require a qualified professional." },
  { label: "Microwave", text: "A low purchase price can make replacement practical, but internal high-voltage components are not a DIY repair." },
  { label: "Air conditioner & mini-split", text: "Include installation and efficiency differences. Refrigerant handling and fixed electrical work require qualified service." },
  { label: "Small appliance", text: "Compare repair, shipping, and parts with a replacement that has a suitable warranty; do not open sealed electrical assemblies." },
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
            <div role="status" className="rounded-xl border border-line bg-canvas-muted p-6 text-ink-soft sm:p-10">
              <p>Loading the interactive calculator. The guidance below is available now.</p>
              <div aria-hidden="true" className="mt-5 grid gap-3 sm:grid-cols-2"><div className="h-12 animate-pulse rounded-md bg-canvas" /><div className="h-12 animate-pulse rounded-md bg-canvas" /></div>
            </div>
          }
        >
          <FixOrReplaceCalculator />
        </Suspense>
      </div>
      <FixOrReplaceNoScriptFallback />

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

      <section aria-labelledby="appliance-guidance-title" className="mt-12">
        <h2 id="appliance-guidance-title" className="text-2xl font-semibold tracking-tight text-ink">Consider the appliance, not just the price</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-soft">The calculator uses the figures you enter. These practical prompts help account for installation, urgency, and safety differences; they are not product-specific repair instructions.</p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {APPLIANCE_GUIDANCE.map((item) => <li key={item.label} className="rounded-xl border border-line bg-canvas p-4"><h3 className="font-semibold text-ink">{item.label}</h3><p className="mt-2 text-sm leading-6 text-ink-soft">{item.text}</p></li>)}
        </ul>
      </section>

      <p className="mt-8 flex items-start gap-2 rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">
        <Info aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-safety-700" />
        <span>
          This calculator is a planning aid, not financial advice or a price promise. It cannot see
          local parts prices, warranty terms, or the true condition of your machine. For gas,
          refrigerant, or mains-voltage faults, always use a locally qualified professional — and compare their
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
