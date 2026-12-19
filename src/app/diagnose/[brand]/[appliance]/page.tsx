import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, Clock3 } from "lucide-react";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  APPLIANCE_DISPLAY,
  BRAND_DISPLAY,
  getTreesForBrandAppliance,
  listBrandApplianceCombos,
} from "@/data/trees";
import { breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";
import { getSourceCoverage, getSourceCoverageAccessibleLabel, getSourceCoverageLabel, SOURCE_COVERAGE_EXPLANATION } from "@/lib/diagnostics/provenance";
import type { ApplianceType } from "@/types/diagnostic";

interface HubParams {
  brand: string;
  appliance: string;
}

type HubPageProps = { params: Promise<HubParams> };

// Cache Components: wait for the complete static page on an unlisted URL so
// notFound() can return a real 404 instead of a streamed 200 fallback.
export const ensureStatic = "navigation";

function applianceLabel(appliance: string): string {
  return Object.prototype.hasOwnProperty.call(APPLIANCE_DISPLAY, appliance)
    ? APPLIANCE_DISPLAY[appliance as ApplianceType]
    : appliance;
}

export async function generateStaticParams(): Promise<HubParams[]> {
  return listBrandApplianceCombos().map(({ brand, appliance }) => ({ brand, appliance }));
}

export async function generateMetadata({ params }: HubPageProps): Promise<Metadata> {
  const { brand, appliance } = await params;
  const trees = getTreesForBrandAppliance(brand, appliance);
  if (trees.length === 0) notFound();
  const brandName = BRAND_DISPLAY[brand.toLowerCase()] ?? brand;
  const applianceName = applianceLabel(appliance.toLowerCase());
  const canonical = `/diagnose/${brand.toLowerCase()}/${appliance.toLowerCase()}`;
  return {
    title: `${brandName} ${applianceName} diagnostics`,
    description: `Interactive, source-structured ${brandName} ${applianceName.toLowerCase()} troubleshooting trees with safety gates and clear DIY versus professional repair boundaries.`,
    alternates: { canonical },
    ...socialMetadata({
      path: canonical,
      title: `${brandName} ${applianceName} diagnostics | FaultFlow`,
      description: `Step-by-step ${brandName} ${applianceName.toLowerCase()} fault diagnosis.`,
      imagePath: `${canonical}/opengraph-image`,
    }),
  };
}

export default async function BrandApplianceHubPage({ params }: HubPageProps) {
  const { brand, appliance } = await params;
  const trees = getTreesForBrandAppliance(brand, appliance);
  if (trees.length === 0) notFound();
  const brandName = BRAND_DISPLAY[brand.toLowerCase()] ?? brand;
  const applianceName = applianceLabel(appliance.toLowerCase());
  const canonical = `/diagnose/${brand.toLowerCase()}/${appliance.toLowerCase()}`;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Diagnostics", path: "/diagnose" },
          { name: `${brandName} ${applianceName}`, path: canonical },
        ])}
      />
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="hover:text-primary-700">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li><Link href="/diagnose" className="hover:text-primary-700">Diagnostics</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">{brandName} {applianceName}</li>
        </ol>
      </nav>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-ink">
        {brandName} {applianceName} diagnostics
      </h1>
      <p className="mt-3 max-w-2xl leading-7 text-ink-soft">
        Choose the error code or symptom that matches your machine. Start with the cheapest checks and stop at the safety boundary when professional work is required.
      </p>
      <ul className="mt-8 space-y-4">
        {trees.map((tree) => (
          <li key={tree.id}>
            <Link
              href={`/diagnose/${brand}/${tree.applianceType}/${tree.slug}`}
              className="block rounded-xl border border-line bg-canvas p-5 transition-colors hover:border-primary-500 hover:bg-primary-50 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-ink">{tree.title}</h2>
                  {tree.errorCode && <p className="mt-1 text-sm font-medium text-primary-700">Error code: {tree.errorCode}</p>}
                </div>
                <ArrowRight aria-hidden="true" className="h-5 w-5 text-primary-600" />
              </div>
              <p className="mt-3 leading-7 text-ink-soft">{tree.summary}</p>
              <div className="mt-4 flex flex-wrap gap-3 text-sm text-ink-soft">
                <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="h-4 w-4" />{tree.estimatedTimeMinutes} min typical</span>
                <span className="capitalize">{tree.difficulty}</span>
                <span
                  title={tree.humanReview ? undefined : SOURCE_COVERAGE_EXPLANATION}
                  aria-label={tree.humanReview ? undefined : getSourceCoverageAccessibleLabel(getSourceCoverage(tree.sources))}
                >
                  {tree.humanReview ? "Field-Verified · named review" : getSourceCoverageLabel(getSourceCoverage(tree.sources))}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
