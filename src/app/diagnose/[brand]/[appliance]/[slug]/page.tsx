import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, ChevronRight, Clock3, ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { DiagnosticEngine } from "@/components/diagnostic/DiagnosticEngine";
import { PrintButton } from "@/components/diagnostic/PrintButton";
import { SourceVerificationPanel } from "@/components/diagnostic/SourceVerificationPanel";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  APPLIANCE_DISPLAY,
  BRAND_DISPLAY,
  diagnosticTrees,
  getTree,
} from "@/data/trees";
import { absoluteUrl, breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo";
import { hasVerifiedModelCompatibility } from "@/lib/diagnostics/provenance";
import type { ApplianceType, DiagnosticTree } from "@/types/diagnostic";

interface TreeParams {
  brand: string;
  appliance: string;
  slug: string;
}

type TreePageProps = { params: Promise<TreeParams> };

// Cache Components: wait for the complete static page on an unlisted URL so
// notFound() can return a real 404 instead of a streamed 200 fallback.
export const ensureStatic = "navigation";

function applianceLabel(appliance: string): string {
  return Object.prototype.hasOwnProperty.call(APPLIANCE_DISPLAY, appliance)
    ? APPLIANCE_DISPLAY[appliance as ApplianceType]
    : appliance;
}

/** Lowest professional estimate across the tree's resolutions, used to prefill the calculator. */
function suggestedRepairCost(tree: DiagnosticTree): number | undefined {
  const minimums = Object.values(tree.nodes)
    .filter((node) => node.type === "resolution_diy" || node.type === "resolution_pro")
    .map((node) => node.estimatedProCost.USD.min)
    .filter((value) => Number.isFinite(value) && value > 0);
  return minimums.length > 0 ? Math.min(...minimums) : undefined;
}

export async function generateStaticParams(): Promise<TreeParams[]> {
  return diagnosticTrees.map((tree) => ({
    brand: tree.brand,
    appliance: tree.applianceType,
    slug: tree.slug,
  }));
}

export async function generateMetadata({ params }: TreePageProps): Promise<Metadata> {
  const { brand, appliance, slug } = await params;
  const tree = getTree(brand, appliance, slug);
  if (!tree) notFound();
  const canonical = `/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`;
  return {
    title: tree.title,
    description: tree.summary,
    keywords: [...tree.symptomKeywords, tree.errorCode].filter((value): value is string => Boolean(value)),
    alternates: { canonical },
    openGraph: {
      title: `${tree.title} | FaultFlow`,
      description: tree.summary,
      url: canonical,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: `${tree.title} | FaultFlow`,
      description: tree.summary,
    },
  };
}

export default async function DiagnosticTreePage({ params }: TreePageProps) {
  const { brand, appliance, slug } = await params;
  const tree = getTree(brand, appliance, slug);
  if (!tree) notFound();
  const brandName = BRAND_DISPLAY[tree.brand] ?? tree.brand;
  const applianceName = applianceLabel(tree.applianceType);
  const hubPath = `/diagnose/${tree.brand}/${tree.applianceType}`;
  const treePath = `/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`;
  const repairEstimate = suggestedRepairCost(tree);
  const calculatorHref = repairEstimate
    ? `/fix-or-replace?repair=${repairEstimate}&currency=USD`
    : "/fix-or-replace";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Diagnostics", path: "/diagnose" },
          { name: `${brandName} ${applianceName}`, path: hubPath },
          { name: tree.title, path: treePath },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: tree.title,
          description: tree.summary,
          dateModified: tree.lastCheckedAt,
          mainEntityOfPage: absoluteUrl(treePath),
          author: { "@type": "Organization", name: "FaultFlow" },
          publisher: { "@type": "Organization", name: "FaultFlow" },
        }}
      />
      {tree.faqs.length > 0 && <JsonLd data={faqPageJsonLd(tree.faqs)} />}

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="hover:text-primary-700">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li><Link href="/diagnose" className="hover:text-primary-700">Diagnostics</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li><Link href={hubPath} className="hover:text-primary-700">{brandName} {applianceName}</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="max-w-full truncate text-ink">{tree.title}</li>
        </ol>
      </nav>

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
          {tree.errorCode && <span className="rounded-full bg-primary-50 px-3 py-1 font-semibold text-primary-800">{tree.errorCode}</span>}
          <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="h-4 w-4" />{tree.estimatedTimeMinutes} min typical</span>
          <span className="capitalize">{tree.difficulty}</span>
          <span className="ml-auto"><PrintButton /></span>
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{tree.title}</h1>
        <p className="mt-4 max-w-3xl leading-7 text-ink-soft">{tree.summary}</p>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="min-w-0">
          <DiagnosticEngine tree={tree} />
        </div>
        <aside className="space-y-5 lg:sticky lg:top-24" aria-label="Diagnostic information">
          <SourceVerificationPanel tree={tree} />
          <section aria-labelledby="safety-prerequisites" className="rounded-lg border border-safety-300 bg-safety-50 p-4">
            <h2 id="safety-prerequisites" className="flex items-center gap-2 font-semibold text-ink"><ShieldCheck aria-hidden="true" className="h-5 w-5 text-safety-700" />Safety prerequisites</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-ink-soft">
              {tree.safetyPrerequisites.map((prerequisite, index) => <li key={`safety-${index}`}>{prerequisite}</li>)}
            </ul>
          </section>
          <section aria-labelledby="repair-or-replace" className="rounded-lg border border-line bg-canvas p-4">
            <h2 id="repair-or-replace" className="flex items-center gap-2 font-semibold text-ink"><Calculator aria-hidden="true" className="h-5 w-5 text-primary-600" />Repair or replace?</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Got a repair quote? Compare five years of repairs with the cost of a new machine.
            </p>
            <Link
              href={calculatorHref}
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-action px-4 text-sm font-semibold text-white transition-colors hover:bg-action-hover"
            >
              Open the calculator
            </Link>
          </section>
        </aside>
      </div>

      {hasVerifiedModelCompatibility(tree) && <section aria-labelledby="compatible-models" className="mt-10 rounded-xl border border-line p-5 sm:p-6">
        <h2 id="compatible-models" className="text-xl font-semibold text-ink">Verified model compatibility index</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">Model-prefix mappings are shown with their review status. A pending entry is not a confirmed compatibility claim.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-left text-sm">
            <caption className="sr-only">Model prefixes associated with this diagnostic tree</caption>
            <thead><tr className="border-b border-line text-ink-soft"><th scope="col" className="py-2 pr-4 font-medium">Prefix</th><th scope="col" className="px-4 py-2 font-medium">Series / scope</th><th scope="col" className="py-2 pl-4 font-medium">Status</th></tr></thead>
            <tbody>
              {tree.compatibleModelPrefixes.map((model) => (
                <tr key={model.prefix} className="border-b border-line last:border-0">
                  <th scope="row" className="py-3 pr-4 font-mono font-semibold text-ink">{model.prefix}</th>
                  <td className="px-4 py-3 text-ink-soft">{model.seriesName}</td>
                  <td className="py-3 pl-4"><span className={model.verificationStatus === "verified" ? "text-diy-800" : "text-safety-900"}>{model.verificationStatus === "verified" ? "Verified" : "Needs review"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>}

      <section aria-labelledby="diagnostic-faqs" className="mt-10">
        <h2 id="diagnostic-faqs" className="text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <div className="mt-4 space-y-3">
          {tree.faqs.map((faq) => (
            <details key={faq.question} className="print-avoid-break rounded-lg border border-line p-4">
              <summary className="cursor-pointer font-semibold text-ink">{faq.question}</summary>
              <p className="mt-3 leading-7 text-ink-soft">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
