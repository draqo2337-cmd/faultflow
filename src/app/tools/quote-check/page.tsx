import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, CircleDollarSign } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { QuoteCheckTool } from "@/components/tools/QuoteCheckTool";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "Appliance Repair Quote Shield",
  description:
    "Review an appliance repair estimate against cited regional price guides and selected source-backed error-code context.",
  alternates: { canonical: "/tools/quote-check" },
  ...socialMetadata({
    path: "/tools/quote-check",
    title: "Quote Shield: Appliance Repair Estimate Review | FaultFlow",
    description:
      "Compare itemized repair estimates with sourced price guides, cited error-code context, and a copy-ready clarification script.",
    imagePath: "/tools/quote-check/opengraph-image",
  }),
};

export default function QuoteCheckPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Quote Shield", path: "/tools/quote-check" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "FaultFlow Quote Shield",
          url: absoluteUrl("/tools/quote-check"),
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="inline-flex min-h-9 items-center hover:text-primary-700">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Repair quote check</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
          <CircleDollarSign aria-hidden="true" className="h-4 w-4" />
          Free, on-device guide
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Review a repair quote with Quote Shield
        </h1>
        <p className="mt-3 leading-7 text-ink-soft">
          Compare a technician&apos;s quote with the existing cited guide for your appliance, fault, and market. Add line items, optionally select a cited error code, and prepare a polite request for model-specific evidence; a code alone never proves which part has failed.
        </p>
      </header>

      <div className="mt-8">
        <QuoteCheckTool />
      </div>

      <aside className="mt-8 rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">
        <strong className="text-ink">Educational estimates only—not a diagnosis or proof of overcharging.</strong>{" "}
        Repair costs vary by model, location, parts, labor, diagnosis, call-out fees, urgency, and tax. The sources cover particular providers or markets, and some published figures are starting points or exclude a visit fee. Ask what your written quote includes. Never attempt gas, refrigerant, or mains-voltage repairs unless you are qualified.
      </aside>
    </div>
  );
}
