import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, House } from "lucide-react";
import { MyAppliancesPrefilledForm } from "@/components/tools/MyAppliancesPrefilledForm";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

type Props = { searchParams: Promise<{ brand?: string | string[]; appliance?: string | string[]; model?: string | string[] }> };

export const metadata: Metadata = {
  title: "My Home Appliances Passport",
  description: "Keep appliance model details, purchase dates and general maintenance reminders in a private, local-only home inventory.",
  alternates: { canonical: "/my-appliances" },
  ...socialMetadata({
    path: "/my-appliances",
    title: "My Home Appliances Passport | FaultFlow",
    description: "A private appliance inventory with model details, local JSON backups and maintenance reminders.",
    imagePath: "/my-appliances/opengraph-image",
  }),
};

export default function MyAppliancesPage({ searchParams }: Props) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "My appliances", path: "/my-appliances" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "FaultFlow My Home Appliances Passport",
          url: absoluteUrl("/my-appliances"),
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="inline-flex min-h-9 items-center gap-1 hover:text-primary-700"><House aria-hidden="true" className="h-4 w-4" /> Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">My appliances</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">Private · Stored on this device</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">My home appliances passport</h1>
        <p className="mt-3 leading-7 text-ink-soft">Keep model numbers, purchase dates and practical maintenance notes together. Add an appliance once, then use its shortcuts to look up sourced error codes or open the warranty guide.</p>
      </header>

      <div className="mt-8">
        <Suspense fallback={<p role="status" className="rounded-xl border border-line bg-canvas p-5 text-sm text-ink-soft">Loading your locally saved appliance passport…</p>}>
          <MyAppliancesPrefilledForm searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
