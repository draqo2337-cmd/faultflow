"use client";

import { Printer } from "lucide-react";

/** Opens the browser print dialog; global print CSS strips navigation and controls. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-line bg-canvas px-3 text-sm font-medium text-ink-soft transition-colors hover:border-primary-500 hover:text-ink print:hidden"
    >
      <Printer aria-hidden="true" className="h-4 w-4" />
      Print guide
    </button>
  );
}
