import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Wrench } from "lucide-react";
import {
  APPLIANCE_DISPLAY,
  BRAND_DISPLAY,
  listBrandApplianceCombos,
} from "@/data/trees";

export const metadata: Metadata = {
  title: "Browse appliance diagnostics",
  description: "Browse source-structured interactive diagnostic trees by appliance brand and type.",
  alternates: { canonical: "/diagnose" },
};

export default function DiagnoseIndexPage() {
  const combos = listBrandApplianceCombos();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Browse appliance diagnostics</h1>
      <p className="mt-3 max-w-2xl leading-7 text-ink-soft">
        Choose a brand and appliance to open a focused diagnostic tree. Every physical inspection path includes a mandatory safety gate.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {combos.map(({ brand, appliance }) => (
          <li key={`${brand}-${appliance}`}>
            <Link
              href={`/diagnose/${brand}/${appliance}`}
              className="flex min-h-[88px] items-center justify-between gap-4 rounded-xl border border-line bg-canvas p-5 transition-colors hover:border-primary-500 hover:bg-primary-50"
            >
              <span className="flex items-center gap-3">
                <Wrench aria-hidden="true" className="h-6 w-6 text-primary-600" />
                <span>
                  <span className="block font-semibold text-ink">{BRAND_DISPLAY[brand] ?? brand}</span>
                  <span className="mt-1 block text-sm text-ink-soft">{APPLIANCE_DISPLAY[appliance]}</span>
                </span>
              </span>
              <ArrowRight aria-hidden="true" className="h-5 w-5 text-primary-600" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
