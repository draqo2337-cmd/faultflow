import Link from "next/link";
import { Wrench } from "lucide-react";

/**
 * Shared header. Server component for now — Phase 5 adds the SmartSearchBar
 * client component and brand/appliance navigation here.
 */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md font-semibold tracking-tight text-ink"
        >
          <Wrench aria-hidden="true" className="h-5 w-5 text-primary-600" />
          <span className="text-lg">FaultFlow</span>
        </Link>
        <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
          MVP in build
        </span>
      </nav>
    </header>
  );
}
