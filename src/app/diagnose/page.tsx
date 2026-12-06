import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { DiagnosticFinder } from "@/components/search/DiagnosticFinder";
import { SourceConstrainedHelper } from "@/components/search/SourceConstrainedHelper";
import { JsonLd } from "@/components/seo/JsonLd";
import { searchIndex } from "@/data/search-index";
import { breadcrumbJsonLd } from "@/lib/seo";
import { applianceCategories, brands } from "@/data/catalog";
import { errorCodes } from "@/data/error-codes";
import { SiteMetricsSummary } from "@/components/layout/SiteMetricsSummary";
import { getSiteMetrics } from "@/lib/metrics";
import { socialMetadata } from "@/lib/seo/social";
import { triageIndex } from "@/lib/search/triage-index";

export const metadata: Metadata = {
  title: "Browse appliance diagnostics",
  description:
    "Search and filter interactive appliance troubleshooting by brand, type, error code, and symptom.",
  alternates: { canonical: "/diagnose" },
  ...socialMetadata({
    path: "/diagnose",
    title: "Browse appliance diagnostics | FaultFlow",
    description: "Search and filter interactive diagnostic trees by brand, appliance, error code, and symptom.",
    imagePath: "/diagnose/opengraph-image",
  }),
};

export default function DiagnoseIndexPage() {
  const metrics = getSiteMetrics();
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Diagnostics", path: "/diagnose" },
        ])}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li>
            <Link href="/" className="hover:text-primary-700">Home</Link>
          </li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Diagnostics</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Browse appliance diagnostics
        </h1>
        <p className="mt-3 leading-7 text-ink-soft">
          Search step-by-step troubleshooting by error code, brand, or symptom. Listed catalog coverage is not a promise that every model is included. We show a safety checklist before any check that could expose you to internal hazards.
        </p>
      </header>

      <div className="mt-6">
        <SourceConstrainedHelper index={triageIndex} />
      </div>

      <p className="mt-4 text-sm">
        <Link href="/tools/model-finder" className="font-semibold text-primary-700 hover:underline">Where is my model number?</Link>
      </p>

      <SiteMetricsSummary metrics={metrics} className="mt-6" />

      <section aria-labelledby="catalog-categories" className="mt-7">
        <h2 id="catalog-categories" className="text-lg font-semibold text-ink">Browse error codes by appliance</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {applianceCategories.map((category) => {
            const count = errorCodes.filter((entry) => entry.appliance === category.slug).length;
            return <li key={category.slug}><Link href={`/error-codes?appliance=${category.slug}`} className="flex min-h-12 items-center justify-between rounded-lg border border-line bg-canvas px-3 text-sm hover:border-primary-500"><span className="font-medium text-ink">{category.plural}</span><span className="text-ink-soft">{count}</span></Link></li>;
          })}
        </ul>
        <h2 className="mt-5 text-sm font-semibold text-ink">Browse by brand</h2>
        <div className="mt-2 flex flex-wrap gap-2">{brands.map((brand) => <Link key={brand.slug} href={`/diagnose/${brand.slug}`} className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft hover:border-primary-500 hover:text-primary-700">{brand.name}</Link>)}</div>
      </section>

      <div className="mt-7"><DiagnosticFinder trees={searchIndex} /></div>

      <p className="mt-8 flex items-start gap-2 rounded-xl border border-line bg-canvas-muted p-4 text-sm leading-6 text-ink-soft">
        <ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-diy-700" />
        <span>
          Result badges distinguish checked manufacturer documentation from a recorded technician field
          sign-off. A source citation does not confirm that a procedure applies to every model; check your
          exact manual and stop at any professional-only safety boundary.
        </span>
      </p>
    </div>
  );
}
