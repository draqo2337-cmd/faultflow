import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SourceConstrainedHelper } from "@/components/search/SourceConstrainedHelper";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";
import { triageIndex } from "@/lib/search/triage-index";

export const metadata: Metadata = {
  title: "Source-Constrained Appliance Helper",
  description: "Describe an appliance fault in everyday language and match only existing cited manuals, codes, and interactive diagnostic trees.",
  alternates: { canonical: "/tools/triage-helper" },
  ...socialMetadata({
    path: "/tools/triage-helper",
    title: "Source-Constrained Appliance Helper | FaultFlow",
    description: "Find existing cited appliance codes and guided diagnostics without guessed repair advice.",
    imagePath: "/tools/triage-helper/opengraph-image",
  }),
};

export default function TriageHelperPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Tools", path: "/tools" }, { name: "Source-Constrained Helper", path: "/tools/triage-helper" }])} />
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="inline-flex min-h-9 items-center hover:text-primary-700">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li><Link href="/tools" className="inline-flex min-h-9 items-center hover:text-primary-700">Tools</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Source-Constrained Helper</li>
        </ol>
      </nav>
      <header className="mt-6 mb-5 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Describe the fault in your own words</h1>
        <p className="mt-3 leading-7 text-ink-soft">We match only cited information already in FaultFlow. If the available sources do not support a match, we will say so rather than invent a diagnosis.</p>
      </header>
      <SourceConstrainedHelper index={triageIndex} />
    </div>
  );
}
