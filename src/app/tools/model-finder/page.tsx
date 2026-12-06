import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, House } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { ModelFinderTool, type ModelFinderCode } from "@/components/tools/ModelFinderTool";
import { errorCodes, getEntryPath } from "@/data/error-codes";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

const MODEL_FINDER_DESCRIPTION = "Find manufacturer-published rating-plate locations, decode cautious model-prefix hints, and open related appliance guides.";

export const metadata: Metadata = {
  title: "Appliance Model Number and Rating-Plate Finder",
  description: MODEL_FINDER_DESCRIPTION,
  alternates: { canonical: "/tools/model-finder" },
  ...socialMetadata({
    path: "/tools/model-finder",
    title: "Appliance Model Number and Rating-Plate Finder | FaultFlow",
    description: MODEL_FINDER_DESCRIPTION,
    imagePath: "/tools/model-finder/opengraph-image",
  }),
};

const modelFinderCodes: readonly ModelFinderCode[] = errorCodes.map((entry) => ({
  brand: entry.brand,
  appliance: entry.appliance,
  code: entry.code,
  title: entry.title,
  href: getEntryPath(entry),
  meaning: entry.plainEnglishMeaning,
  sourceTitle: entry.source.title,
  sourcePublisher: entry.source.publisher,
  sourceUrl: entry.source.url,
}));

export default function ModelFinderPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd data={breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Tools", path: "/tools" },
        { name: "Model number finder", path: "/tools/model-finder" },
      ])} />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "FaultFlow Appliance Model Number and Rating-Plate Finder",
        url: absoluteUrl("/tools/model-finder"),
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      }} />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="inline-flex min-h-9 items-center gap-1 hover:text-primary-700"><House aria-hidden="true" className="h-4 w-4" />Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li><Link href="/tools" className="inline-flex min-h-9 items-center hover:text-primary-700">Tools</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Model number finder</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">Model and label guide</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Where is my appliance model number?</h1>
        <p className="mt-3 leading-7 text-ink-soft">Choose an appliance and brand to see any manufacturer-published label-location guidance we have. A model-prefix hint can help you find a likely brand and category, but it does not confirm an exact model or error-code compatibility.</p>
      </header>

      <div className="mt-8">
        <ModelFinderTool codes={modelFinderCodes} />
      </div>

      <p className="mt-7 rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">
        <strong className="text-ink">Safety:</strong> look only at normally accessible surfaces. Do not remove a panel, move a heavy appliance unsafely, or reach near wiring to locate a label. Follow the exact model manual or contact the manufacturer if the label is not visible.
      </p>
    </div>
  );
}
