import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ErrorCodeBrowser } from "@/components/catalog/ErrorCodeBrowser";
import { ErrorCodeNoScriptFallback } from "@/components/catalog/ErrorCodeNoScriptFallback";
import { JsonLd } from "@/components/seo/JsonLd";
import { errorCodes } from "@/data/error-codes";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";
import { getSiteMetrics } from "@/lib/metrics";
import { makeErrorCodeBrowserEntries } from "@/lib/catalog/error-code-browser";

export const metadata: Metadata = {
  title: "Appliance Error Code Lookup",
  description: "Search source-cited appliance error codes by code, brand, model scope, symptom, severity, and appliance category.",
  alternates: { canonical: "/error-codes" },
  ...socialMetadata({
    path: "/error-codes",
    title: "Appliance Error Code Lookup | FaultFlow",
    description: "Search sourced appliance fault codes across brands and categories.",
    imagePath: "/error-codes/opengraph-image",
  }),
};

type Props = { searchParams: Promise<{ q?: string; appliance?: string; brand?: string; region?: string; severity?: string; tree?: string; sort?: string }> };

export default function ErrorCodesPage({ searchParams }: Props) {
  const metrics = getSiteMetrics();
  return <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
    <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Error codes", path: "/error-codes" }])} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: "FaultFlow Appliance Error Code Lookup", description: "Manufacturer-source-cited appliance error code directory.", url: absoluteUrl("/error-codes"), numberOfItems: metrics.errorCodeEntries }} />
    <header className="max-w-3xl">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">Manufacturer-source catalog</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Appliance error code lookup</h1>
      <p className="mt-3 leading-7 text-ink-soft">Search by code, brand, model, or symptom. Each entry identifies its cited source and distinguishes exact model-series evidence from broader support-guide scope.</p>
      <p className="mt-3 text-sm"><Link href="/tools/model-finder" className="font-semibold text-primary-700 hover:underline">Where is my model number?</Link></p>
      <p className="mt-3 text-sm text-ink-soft">{metrics.errorCodeEntries} catalog entries · {metrics.categoriesCovered} appliance categories · {metrics.brandsListed} brands listed</p>
    </header>
    <div className="mt-7">
      <Suspense fallback={<p className="rounded-xl border border-line bg-canvas p-5 text-sm text-ink-soft">Loading the error-code directory…</p>}>
        <ErrorCodeResults searchParams={searchParams} />
      </Suspense>
    </div>
    <ErrorCodeNoScriptFallback entries={errorCodes} />
    <aside className="mt-7 rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft"><strong className="text-ink">Model and safety note:</strong> appliance codes can differ by model and region. Check the exact manual before acting. Quick checks are limited to safe, user-level steps; do not open panels, handle wiring, bypass safety devices, or work on gas, refrigerant, or mains-voltage systems.</aside>
  </div>;
}

async function ErrorCodeResults({ searchParams }: Props) {
  const params = await searchParams;
  return <ErrorCodeBrowser entries={makeErrorCodeBrowserEntries(errorCodes)} initialQuery={params.q ?? ""} initialAppliance={params.appliance ?? "all"} initialBrand={params.brand ?? "all"} initialRegion={params.region ?? "all"} initialSeverity={params.severity ?? "all"} initialHasTree={params.tree ?? "all"} initialSort={params.sort ?? "relevance"} />;
}
