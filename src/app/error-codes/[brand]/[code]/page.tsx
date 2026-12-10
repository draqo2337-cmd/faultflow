import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink, ShieldCheck, Wrench } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { ModelScopeBadge } from "@/components/catalog/ModelScopeBadge";
import { RepairCostWidget } from "@/components/tools/RepairCostWidget";
import { brandBySlug, categoryBySlug } from "@/data/catalog";
import { errorCodes, findErrorCode } from "@/data/error-codes";
import { diagnosticTrees } from "@/data/trees";
import { absoluteUrl, breadcrumbJsonLd, howToJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";
import type { ErrorCodeEntry } from "@/types/catalog";
import { ErrorCodeViewEvent } from "@/components/analytics/ErrorCodeViewEvent";

type Props = { params: Promise<{ brand: string; code: string }> };

function uniqueDescription(entry: ErrorCodeEntry, brandLabel: string): string {
  const applianceLabel = categoryBySlug(entry.appliance)?.label ?? entry.appliance.replaceAll("-", " ");
  const identity = `${brandLabel} ${applianceLabel} code ${entry.code}: `;
  const details = `${entry.plainEnglishMeaning} Source scope: ${entry.modelScopeNote}`;
  const available = Math.max(0, 159 - identity.length);
  const excerpt = details.length > available
    ? `${details.slice(0, Math.max(0, available - 1)).trimEnd()}…`
    : details;
  return `${identity}${excerpt}`;
}

export async function generateStaticParams() {
  const params = errorCodes.flatMap((entry) => [entry.slug, ...(entry.legacySlugs ?? [])]
    .map((code) => ({ brand: entry.brand, code })));
  return [...new Map(params.map((param) => [`${param.brand}/${param.code}`, param])).values()];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand, code } = await params;
  const entry = findErrorCode(brand, code);
  if (!entry) return { title: "Error code not found", robots: { index: false, follow: false } };
  const label = brandBySlug(entry.brand)?.name ?? entry.brand;
  const description = uniqueDescription(entry, label);
  const title = `${label} ${entry.appliance.replaceAll("-", " ")} ${entry.code}: ${entry.title}`;
  const canonical = `/error-codes/${entry.brand}/${entry.slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    ...socialMetadata({
      path: canonical,
      title: `${title} | FaultFlow`,
      description,
      imagePath: `${canonical}/opengraph-image`,
      type: "article",
    }),
  };
}

function linkedTree(entry: ErrorCodeEntry) {
  if (!entry.linkedTreeSlug) return undefined;
  return diagnosticTrees.find((tree) => tree.id === entry.linkedTreeSlug || tree.slug === entry.linkedTreeSlug);
}

export default async function ErrorCodePage({ params }: Props) {
  const { brand: brandSlug, code: codeSlug } = await params;
  const entry = findErrorCode(brandSlug, codeSlug);
  if (!entry) notFound();
  if (codeSlug !== entry.slug) redirect(`/error-codes/${entry.brand}/${entry.slug}`);
  const brand = brandBySlug(entry.brand);
  const label = brand?.name ?? entry.brand;
  const applianceLabel = categoryBySlug(entry.appliance)?.label ?? entry.appliance;
  const canonical = `/error-codes/${entry.brand}/${entry.slug}`;
  const tree = linkedTree(entry);
  const treeUrl = tree ? `/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}` : undefined;
  const title = `${label} ${applianceLabel} ${entry.code}: ${entry.title}`;
  const relatedEntries = errorCodes
    .filter((candidate) => candidate.brand === entry.brand
      && candidate.appliance === entry.appliance
      && candidate.slug !== entry.slug)
    .sort((left, right) => left.code.localeCompare(right.code, undefined, { numeric: true, sensitivity: "base" }))
    .slice(0, 4);

  return <article className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
    <ErrorCodeViewEvent eventKey={`${entry.brand}:${entry.slug}`} />
    <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Error codes", path: "/error-codes" }, { name: label, path: `/diagnose/${entry.brand}` }, { name: entry.code, path: canonical }])} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: title, description: entry.plainEnglishMeaning, mainEntityOfPage: absoluteUrl(canonical), author: { "@type": "Organization", name: "FaultFlow" }, publisher: { "@type": "Organization", name: "FaultFlow" }, citation: entry.source.url }} />
    {entry.safeQuickChecks.length > 0 && <JsonLd data={howToJsonLd({
      name: `Safe quick checks for ${label} ${applianceLabel} ${entry.code}`,
      description: entry.plainEnglishMeaning,
      path: canonical,
      steps: entry.safeQuickChecks,
    })} />}
    <nav aria-label="Breadcrumb" className="text-sm text-ink-soft"><ol className="flex flex-wrap items-center gap-3"><li><Link href="/error-codes" className="inline-flex min-h-9 items-center gap-1 hover:text-primary-700"><ArrowLeft aria-hidden="true" className="h-4 w-4" />All error codes</Link></li><li aria-hidden="true">/</li><li><Link href={`/diagnose/${entry.brand}`} className="inline-flex min-h-9 items-center hover:text-primary-700">{label} diagnostics</Link></li><li aria-hidden="true">/</li><li aria-current="page" className="font-medium text-ink">{entry.code} guide</li></ol></nav>
    <header className="mt-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft"><span>{label}</span><span aria-hidden="true">·</span><span>{applianceLabel}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${entry.severity === "pro_only" ? "bg-pro-100 text-pro-900" : entry.severity === "caution" ? "bg-safety-100 text-safety-900" : "bg-diy-100 text-diy-900"}`}>{entry.severity.replace("_", " ")}</span></div>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl"><span className="font-mono">{entry.code}</span> — {entry.title}</h1>
      {entry.aliases?.length ? <p className="mt-2 text-sm text-ink-soft">Also listed as: <span className="font-mono">{entry.aliases.join(", ")}</span></p> : null}
      <p className="mt-4 text-lg leading-8 text-ink-soft">{entry.plainEnglishMeaning}</p>
    </header>

    <section className="mt-7 rounded-xl border border-line bg-canvas p-5" aria-labelledby="model-scope"><div className="flex flex-wrap items-center gap-3"><h2 id="model-scope" className="text-lg font-semibold text-ink">Model applicability</h2><ModelScopeBadge confidence={entry.modelScopeConfidence} /></div>
      {entry.modelSeriesVerified && entry.models.length ? <><p className="mt-2 text-sm text-ink-soft">Model series explicitly named by the cited source:</p><ul className="mt-2 flex flex-wrap gap-2">{entry.models.map((model) => <li key={model} className="rounded-full bg-canvas-muted px-3 py-1 font-mono text-sm text-ink">{model}</li>)}</ul></> : <p className="mt-2 text-sm leading-6 text-ink-soft">The source does not identify exact affected model series. Its documented scope is: <strong className="font-medium text-ink">{entry.modelScopeNote}</strong> Confirm the fault meaning against the exact model manual before using these checks.</p>}
    </section>

    <div className="mt-6 grid gap-6 md:grid-cols-2">
      <section className="rounded-xl border border-line bg-canvas p-5" aria-labelledby="causes"><h2 id="causes" className="flex items-center gap-2 text-lg font-semibold text-ink"><Wrench aria-hidden="true" className="h-5 w-5 text-primary-600" />Likely causes in the cited source scope</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-ink-soft">{entry.likelyCauses.map((cause) => <li key={cause}>{cause}</li>)}</ul></section>
      <section className="rounded-xl border border-line bg-canvas p-5" aria-labelledby="quick-checks"><h2 id="quick-checks" className="flex items-center gap-2 text-lg font-semibold text-ink"><ShieldCheck aria-hidden="true" className="h-5 w-5 text-diy-700" />Safe quick checks</h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-ink-soft">{entry.safeQuickChecks.map((check) => <li key={check}>{check}</li>)}</ol></section>
    </div>

    <aside className="mt-6 rounded-xl border border-safety-300 bg-safety-50 p-5"><h2 className="font-semibold text-ink">Safety note</h2><p className="mt-2 text-sm leading-6 text-ink-soft">{entry.safetyNote}</p></aside>

    <section className="mt-6 rounded-xl border border-line bg-canvas p-5" aria-labelledby="source"><h2 id="source" className="text-lg font-semibold text-ink">Manufacturer source</h2><p className="mt-2 text-sm font-medium text-ink">{entry.source.title} · {entry.source.publisher}</p>{entry.source.evidenceNote && <p className="mt-2 text-sm leading-6 text-ink-soft">{entry.source.evidenceNote}</p>}<a href={entry.source.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary-700 hover:underline">Read cited source <ExternalLink aria-hidden="true" className="h-4 w-4" /></a></section>

    <div className="mt-6">
      <RepairCostWidget
        idPrefix={`error-code-cost-${entry.brand}-${entry.slug}`}
        appliance={entry.appliance}
        brand={entry.brand}
        errorCode={entry.code}
      />
    </div>

    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      {treeUrl && <Link href={treeUrl} className="rounded-xl bg-action p-4 text-sm font-semibold text-white hover:bg-action-hover"><span className="block">Open the interactive diagnostic</span><span className="mt-1 block font-normal text-white/80">A source-cited tree is available for a related fault.</span></Link>}
      <Link href={`/fix-or-replace?brand=${encodeURIComponent(label)}&code=${encodeURIComponent(entry.code)}`} className="rounded-xl border border-line bg-canvas p-4 text-sm font-semibold text-primary-700 hover:border-primary-500 hover:bg-canvas-muted"><span className="block">Compare repair or replacement</span><span className="mt-1 block font-normal text-ink-soft">The calculator will keep this code as context; enter your actual quote and replacement cost.</span></Link>
    </div>

    {relatedEntries.length > 0 && <section className="mt-8" aria-labelledby="related-codes">
      <h2 id="related-codes" className="text-xl font-semibold text-ink">More {label} {applianceLabel} codes</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {relatedEntries.map((related) => <li key={related.id}>
          <Link href={`/error-codes/${related.brand}/${related.slug}`} className="block rounded-lg border border-line bg-canvas p-4 hover:border-primary-500 hover:bg-canvas-muted">
            <span className="font-mono font-semibold text-primary-700">{related.code}</span>
            <span className="mt-1 block font-medium text-ink">{related.title}</span>
            <span className="mt-2 block text-sm text-ink-soft">Read this sourced code guide</span>
          </Link>
        </li>)}
      </ul>
    </section>}
  </article>;
}
