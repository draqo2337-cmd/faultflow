import Link from "next/link";
import { useId } from "react";

export function ZeroResultPaths() {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="mt-5 text-left">
      <h3 id={titleId} className="text-sm font-semibold text-ink">Try one of these next steps</h3>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        <li className="rounded-lg border border-line bg-canvas p-3">
          <Link href="/tools/blink-counter" className="block min-h-11 text-sm font-semibold text-primary-700 hover:underline">
            No screen? Count the blinking lights
          </Link>
          <p className="mt-1 text-xs leading-5 text-ink-soft">Check for a source-backed match from an indicator pattern.</p>
        </li>
        <li className="rounded-lg border border-line bg-canvas p-3">
          <p className="text-sm font-semibold text-ink">Browse by symptom or brand</p>
          <div className="mt-1 flex flex-wrap gap-x-3 text-sm">
            <Link href="/diagnose" className="min-h-9 inline-flex items-center font-semibold text-primary-700 hover:underline">Symptoms</Link>
            <Link href="/brands" className="min-h-9 inline-flex items-center font-semibold text-primary-700 hover:underline">Brands</Link>
          </div>
        </li>
        <li className="rounded-lg border border-line bg-canvas p-3">
          <Link href="/contact" className="block min-h-11 text-sm font-semibold text-primary-700 hover:underline">
            Request a missing code or model
          </Link>
          <p className="mt-1 text-xs leading-5 text-ink-soft">Tell FaultFlow what you could not find.</p>
        </li>
      </ul>
    </section>
  );
}
