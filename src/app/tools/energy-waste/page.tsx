import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Zap } from "lucide-react";
import { EnergyWasteEstimator } from "@/components/tools/EnergyWasteEstimator";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "Appliance Energy Waste Estimator",
  description: "Estimate illustrative extra electricity use and cost for common appliance conditions using your own annual kWh and local tariff.",
  alternates: { canonical: "/tools/energy-waste" },
  ...socialMetadata({
    path: "/tools/energy-waste",
    title: "Appliance Energy Waste Estimator | FaultFlow",
    description: "Explore sourced appliance-energy scenarios with regional rate references and editable local electricity costs.",
    imagePath: "/tools/energy-waste/opengraph-image",
  }),
};

export default function EnergyWastePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Tools", path: "/tools" }, { name: "Energy waste estimator", path: "/tools/energy-waste" }])} />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "FaultFlow Appliance Energy Waste Estimator",
        url: absoluteUrl("/tools/energy-waste"),
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      }} />
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="inline-flex min-h-9 items-center hover:text-primary-700">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li><Link href="/tools" className="inline-flex min-h-9 items-center hover:text-primary-700">Tools</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Energy waste estimator</li>
        </ol>
      </nav>
      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800"><Zap aria-hidden="true" className="h-4 w-4" />Free planning tool</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Estimate appliance energy waste</h1>
        <p className="mt-3 leading-7 text-ink-soft">Explore an illustrative scenario for an older or poorly maintained appliance. Use the annual kWh from your energy label and edit the electricity rate to match your bill. The result is a planning estimate, not a meter reading or a promise of savings.</p>
      </header>
      <div className="mt-8"><EnergyWasteEstimator /></div>
      <p className="mt-6 rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">The selected condition factor and source are shown beside the estimate. Check your appliance manual and energy bill; do not open the appliance or attempt electrical, refrigerant, or gas repairs to reduce energy use.</p>
    </div>
  );
}
