import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Lightbulb } from "lucide-react";
import { BlinkCounter } from "@/components/tools/BlinkCounter";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "Appliance LED Blink-Code Counter",
  description:
    "Count a repeating appliance indicator-light pattern and compare it with cited manufacturer blink-code references.",
  alternates: { canonical: "/tools/blink-counter" },
  ...socialMetadata({
    path: "/tools/blink-counter",
    title: "Appliance LED Blink-Code Counter | FaultFlow",
    description: "Count an appliance LED pattern and look for a cited manufacturer-code match.",
    imagePath: "/tools/blink-counter/opengraph-image",
  }),
};

export default function BlinkCounterPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blink-code counter", path: "/tools/blink-counter" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "FaultFlow Appliance LED Blink-Code Counter",
          url: absoluteUrl("/tools/blink-counter"),
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="min-h-9 inline-flex items-center hover:text-primary-700">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Blink-code counter</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
          <Lightbulb aria-hidden="true" className="h-4 w-4" />
          Free, on-device tool
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Count an appliance blink code
        </h1>
        <p className="mt-3 leading-7 text-ink-soft">
          Some appliances communicate through a repeating indicator-light pattern instead of a display. Count one tap per flash; after a quiet pause, FaultFlow checks whether a matching code is listed in the cited manufacturer references for the selected brand and appliance.
        </p>
      </header>

      <div className="mt-8">
        <BlinkCounter />
      </div>

      <aside className="mt-8 rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">
        <strong className="text-ink">Use the exact model manual.</strong> Blink meanings are not universal across brands, model families, or control boards. A missing match does not mean the appliance has no fault. This tool only counts flashes and provides educational references; it does not diagnose internal components or replace qualified service.
      </aside>
    </div>
  );
}
