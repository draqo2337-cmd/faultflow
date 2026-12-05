import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Wrench } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { CATEGORY_LABELS, applianceCategories, brands, diagnosticAppliance } from "@/data/catalog";
import { brandCounts, errorCodesForBrand } from "@/data/error-codes";
import { diagnosticTrees } from "@/data/trees";
import { breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";
import { SiteMetricsSummary } from "@/components/layout/SiteMetricsSummary";
import { getSiteMetrics } from "@/lib/metrics";

export const metadata: Metadata = {
  title: "Appliance Brand Directory",
  description: "Browse appliance brands by the markets represented in linked support sources, see sourced code coverage, and open interactive diagnostics.",
  alternates: { canonical: "/brands" },
  ...socialMetadata({
    path: "/brands",
    title: "Appliance Brand Directory | FaultFlow",
    description: "Browse brands and their documented appliance troubleshooting coverage.",
    imagePath: "/brands/opengraph-image",
  }),
};

const markets = ["US", "UK & EU", "Global"] as const;

export default function BrandsPage() {
  const counts = brandCounts();
  const metrics = getSiteMetrics();
  return <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
    <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Brands", path: "/brands" }])} />
    <header className="max-w-3xl">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">Brand directory</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Appliance brands</h1>
      <p className="mt-3 leading-7 text-ink-soft">Browse the markets represented by the linked support material. These source-market groups are not a complete list of where each brand sells products. Counts reflect catalog entries and interactive troubleshooting currently listed; coverage varies by category and model.</p>
    </header>
    <SiteMetricsSummary metrics={metrics} className="mt-6" />
    <div className="mt-8 space-y-9">
      {markets.map((market) => <section key={market} aria-labelledby={`market-${market}`}>
        <h2 id={`market-${market}`} className="text-xl font-semibold text-ink">{market}</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {brands.filter((brand) => brand.marketCoverage === market).map((brand) => {
            const total = counts[brand.slug] ?? { codes: 0, verifiedModelSeries: 0 };
            const trees = diagnosticTrees.filter((tree) => tree.brand === brand.slug || tree.brandAliases?.includes(brand.slug));
            const codes = errorCodesForBrand(brand.slug);
            const categories = applianceCategories
              .filter((category) => codes.some((entry) => entry.appliance === category.slug)
                || trees.some((tree) => tree.applianceType === diagnosticAppliance(category.slug)))
              .map((category) => CATEGORY_LABELS[category.slug]);
            return <li key={brand.slug}><Link href={`/diagnose/${brand.slug}`} className="group block h-full rounded-xl border border-line bg-canvas p-5 transition-colors hover:border-primary-500 hover:bg-canvas-muted">
              <div className="flex items-start justify-between gap-3"><h3 className="text-lg font-semibold text-ink">{brand.name}</h3><ArrowRight aria-hidden="true" className="h-5 w-5 text-primary-600 transition-transform group-hover:translate-x-1" /></div>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-soft"><span className="inline-flex items-center gap-1"><BookOpen aria-hidden="true" className="h-3.5 w-3.5" />{total.codes} code entries</span><span className="inline-flex items-center gap-1"><Wrench aria-hidden="true" className="h-3.5 w-3.5" />{trees.length} diagnostics</span></div>
              {categories.length > 0 && <p className="mt-3 text-xs text-ink-soft">Listed categories: {categories.join(", ")}</p>}
            </Link></li>;
          })}
        </ul>
      </section>)}
    </div>
    <p className="mt-8 text-sm text-ink-soft">Browse the <Link href="/error-codes" className="font-semibold text-primary-700 hover:underline">full error-code directory</Link> or <Link href="/diagnose" className="font-semibold text-primary-700 hover:underline">all interactive diagnostics</Link>. Catalog coverage will vary by brand, category, model, and region.</p>
  </div>;
}
