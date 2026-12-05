"use client";

import { Search } from "lucide-react";

/** Fired by any page-level search affordance; the header owns the dialog. */
export const OPEN_SEARCH_EVENT = "faultflow:open-search";

export function openSiteSearch(): void {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}

/**
 * Looks like a search field, behaves like a button: it opens the shared
 * accessible search dialog owned by the header.
 */
export function SearchTrigger({ label = "Search tools, symptoms, brands, or error codes" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={openSiteSearch}
      className="flex min-h-[56px] w-full items-center gap-3 rounded-xl border border-line bg-canvas px-4 text-left text-ink-soft shadow-sm transition-colors hover:border-primary-500 hover:text-ink"
    >
      <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-primary-600" />
      <span className="flex-1 truncate">{label}</span>
      <kbd className="hidden shrink-0 rounded border border-line bg-canvas-muted px-1.5 py-0.5 font-sans text-xs text-ink-soft sm:inline-block">
        Ctrl K
      </kbd>
    </button>
  );
}
