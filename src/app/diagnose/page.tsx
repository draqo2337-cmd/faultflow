import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { DiagnosticFinder } from "@/components/search/DiagnosticFinder";
import { JsonLd } from "@/components/seo/JsonLd";
import { searchIndex } from "@/data/search-index";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Browse appliance diagnostics",
  description:
    "Search and filter source-structured interactive diagnostic trees by appliance brand, type, error code, and symptom.",
  alternates: { canonical: "/diagnose" },
  openGraph: {
    title: "Browse appliance diagnostics | FaultFlow",
    description: "Search and filter interactive diagnostic trees by brand, appliance, error code, and symptom.",
    url: "/diagnose",
  },
};

export default function DiagnoseIndexPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Diagnostics", path: "/diagnose" },
        ])}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li>
            <Link href="/" className="hover:text-primary-700">Home</Link>
          </li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Diagnostics</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Browse appliance diagnostics
        </h1>
        <p className="mt-3 leading-7 text-ink-soft">
          Search by error code, brand, or symptom, then narrow the list by appliance and difficulty.
          Every physical inspection path starts with a mandatory safety gate.
        </p>
      </header>

      <DiagnosticFinder trees={searchIndex} />

      <p className="mt-8 flex items-start gap-2 rounded-xl border border-line bg-canvas-muted p-4 text-sm leading-6 text-ink-soft">
        <ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-diy-700" />
        <span>
          Trees marked <strong className="text-ink">Pending review</strong> are structurally validated and
          source-cited but still awaiting human sign-off against the exact model documentation. They remain
          useful for planning, but are not presented as confirmed manufacturer guidance.
        </span>
      </p>
    </div>
  );
}
