import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, ExternalLink, Wrench } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { brandBySlug, categoryBySlug } from "@/data/catalog";
import { errorCodesForBrand, getEntryPath } from "@/data/error-codes";
import { diagnosticTrees, BRAND_DISPLAY, APPLIANCE_DISPLAY } from "@/data/trees";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

type Props = { params: Promise<{ brand: string }> };

export async function generateStaticParams() {
  const { brands } = await import("@/data/catalog");
  return brands.map((brand) => ({ brand: brand.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand: slug } = await params;
  const brand = brandBySlug(slug);
  if (!brand) return { title: "Brand not found", robots: { index: false, follow: false } };
  const codes = errorCodesForBrand(slug);
  const trees = diagnosticTrees.filter((tree) => tree.brand === slug || tree.brandAliases?.includes(slug));
  const title = `${brand.name} appliance error codes and diagnostics`;
  const description = `Browse ${codes.length} sourced ${brand.name} fault-code entries and ${trees.length} interactive diagnostic trees. Model and region scope varies by source.`;
  return {
    title,
    description,
    alternates: { canonical: `/diagnose/${slug}` },
    ...socialMetadata({
      path: `/diagnose/${slug}`,
      title: `${title} | FaultFlow`,
      description,
      imagePath: `/diagnose/${slug}/opengraph-image`,
    }),
  };
}

export default async function BrandHubPage({ params }: Props) {
  const { brand: slug } = await params;
  const brand = brandBySlug(slug);
  if (!brand) notFound();
  const codes = errorCodesForBrand(slug);
  const trees = diagnosticTrees.filter((tree) => tree.brand === slug || tree.brandAliases?.includes(slug));
  const categoryCounts = new Map<string, number>();
  for (const entry of codes) categoryCounts.set(entry.appliance, (categoryCounts.get(entry.appliance) ?? 0) + 1);
  const series = [...new Set(codes.flatMap((entry) => entry.modelSeriesVerified ? entry.models : []))];
  const categoryLinks = [...categoryCounts].map(([appliance, count]) => ({ appliance, count, label: categoryBySlug(appliance)?.plural ?? appliance }));

  return <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
    <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Brands", path: "/brands" }, { name: brand.name, path: `/diagnose/${slug}` }])} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: `${brand.name} appliance error codes and diagnostics`, url: absoluteUrl(`/diagnose/${slug}`), numberOfItems: codes.length + trees.length, about: { "@type": "Brand", name: brand.name } }} />
    <header className="max-w-3xl">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">{brand.region} · {brand.country} · Support-source market: {brand.marketCoverage}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{brand.name} appliance diagnostics</h1>
      <p className="mt-3 leading-7 text-ink-soft">Browse {codes.length} sourced code entries and {trees.length} interactive diagnostic {trees.length === 1 ? "tree" : "trees"}. Applicability depends on the cited source, exact model, and region.</p>
    </header>

    <div className="mt-6 grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-line bg-canvas p-4"><BookOpen aria-hidden="true" className="h-5 w-5 text-primary-600" /><p className="mt-2 text-2xl font-semibold text-ink">{codes.length}</p><p className="text-sm text-ink-soft">sourced code entries</p></div>
      <div className="rounded-xl border border-line bg-canvas p-4"><Wrench aria-hidden="true" className="h-5 w-5 text-primary-600" /><p className="mt-2 text-2xl font-semibold text-ink">{trees.length}</p><p className="text-sm text-ink-soft">interactive diagnostics</p></div>
      <div className="rounded-xl border border-line bg-canvas p-4"><p className="text-sm font-semibold text-ink">Source-identified series</p><p className="mt-2 text-sm leading-6 text-ink-soft">{series.length ? series.slice(0, 8).join(", ") : "The available entries do not name exact model series; see each source-scope note."}</p></div>
    </div>

    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section aria-labelledby="brand-categories"><h2 id="brand-categories" className="text-xl font-semibold text-ink">Appliance categories</h2>
        {categoryLinks.length ? <ul className="mt-3 space-y-2">{categoryLinks.map((item) => <li key={item.appliance}><Link href={`/error-codes?brand=${slug}&appliance=${item.appliance}`} className="flex min-h-12 items-center justify-between rounded-lg border border-line bg-canvas px-4 hover:border-primary-500"><span className="text-sm font-medium text-ink">{item.label}</span><span className="text-sm text-ink-soft">{item.count} entries</span></Link></li>)}</ul> : <p className="mt-3 rounded-lg border border-line bg-canvas p-4 text-sm leading-6 text-ink-soft">No code entries are currently published for this brand. The listing is a brand directory entry, not a coverage claim.</p>}
        <Link href={`/error-codes?brand=${slug}`} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover">Browse {brand.name} code entries <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
      </section>
      <section aria-labelledby="brand-trees"><h2 id="brand-trees" className="text-xl font-semibold text-ink">Interactive diagnostic trees</h2>
        {trees.length ? <ul className="mt-3 space-y-3">{trees.map((tree) => <li key={tree.id}><Link href={`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`} className="block rounded-xl border border-line bg-canvas p-4 hover:border-primary-500"><span className="text-xs text-ink-soft">{APPLIANCE_DISPLAY[tree.applianceType]}{tree.errorCode ? ` · ${tree.errorCode}` : ""}</span><span className="mt-1 block font-semibold text-ink">{tree.title}</span><span className="mt-2 block text-sm leading-6 text-ink-soft">{tree.summary}</span><span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary-700">Open tree <ArrowRight aria-hidden="true" className="h-4 w-4" /></span></Link></li>)}</ul> : <p className="mt-3 rounded-lg border border-line bg-canvas p-4 text-sm text-ink-soft">No interactive tree is currently published for this brand.</p>}
      </section>
    </div>

    <section className="mt-9" aria-labelledby="brand-codes"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="brand-codes" className="text-xl font-semibold text-ink">Sourced error codes</h2><p className="mt-1 text-sm text-ink-soft">Showing the first 12 entries. Use the directory filters for the full list.</p></div>{codes.length > 12 && <Link href={`/error-codes?brand=${slug}`} className="text-sm font-semibold text-primary-700 hover:underline">View all {codes.length}</Link>}</div>
      {codes.length > 0 && <ul className="mt-3 grid gap-3 sm:grid-cols-2">{codes.slice(0, 12).map((entry) => <li key={entry.id}><article className="h-full rounded-lg border border-line bg-canvas p-4"><p className="font-mono text-sm font-bold text-primary-700">{entry.code}</p><h3 className="mt-1 font-semibold text-ink">{entry.title}</h3><p className="mt-2 text-sm leading-6 text-ink-soft">{entry.plainEnglishMeaning}</p><div className="mt-3 flex flex-wrap gap-3"><Link href={getEntryPath(entry)} className="text-sm font-semibold text-primary-700 hover:underline">Code guide</Link><a href={entry.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:underline">Source <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" /></a></div></article></li>)}</ul>}
    </section>
    <p className="mt-8 text-xs leading-5 text-ink-soft">Available diagnostics include source-specific scopes and remain marked for editorial review where exact model applicability has not been confirmed. Brand label: {BRAND_DISPLAY[slug] ?? brand.name}.</p>
  </div>;
}
