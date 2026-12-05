import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Scale } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { WarrantyRightsTool } from "@/components/tools/WarrantyRightsTool";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "Warranty Rights and Claim Email Helper",
  description:
    "Review general warranty and consumer-rights guidance for the US, UK, EU, and Asia/Other, then draft a polite appliance support email.",
  alternates: { canonical: "/tools/warranty-rights" },
  ...socialMetadata({
    path: "/tools/warranty-rights",
    title: "Warranty Rights and Claim Email Helper | FaultFlow",
    description: "A regional starting point for appliance warranty questions and a copy-ready claim email.",
    imagePath: "/tools/warranty-rights/opengraph-image",
  }),
};

export default function WarrantyRightsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Warranty rights", path: "/tools/warranty-rights" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "FaultFlow Warranty Rights and Claim Email Helper",
          url: absoluteUrl("/tools/warranty-rights"),
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="inline-flex min-h-9 items-center hover:text-primary-700">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Warranty rights</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
          <Scale aria-hidden="true" className="h-4 w-4" />
          Free, on-device guide
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Check your options before paying for a repair
        </h1>
        <p className="mt-3 leading-7 text-ink-soft">
          Enter the purchase details to review general regional guidance and prepare a clear message for the manufacturer. The tool uses static information only and does not send or store your details.
        </p>
      </header>

      <div className="mt-8">
        <WarrantyRightsTool />
      </div>

      <aside className="mt-8 rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">
        <strong className="text-ink">Educational information only, not legal advice.</strong> Consumer rights and warranty coverage depend on your exact model, seller, purchase/delivery date, fault, paperwork, and jurisdiction. This guide cannot decide whether a claim is valid. Review the linked official guidance or contact a qualified local consumer-advice service before relying on a legal deadline.
      </aside>
    </div>
  );
}
