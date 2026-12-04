import Link from "next/link";
import { ArrowRight, Search, ShieldCheck } from "lucide-react";
import { diagnosticTrees } from "@/data/trees";

/**
 * Homepage foundation. Smart search, fuzzy model routing, and quick-browse
 * filters are added in Phase 5; the verified registry is already browsable.
 */
export default function Home() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Diagnose the fault. Decide with confidence.
        </h1>
        <p className="mt-4 text-lg leading-7 text-ink-soft">
          Fast, source-structured Yes/No troubleshooting for washing machines and dishwashers — with mandatory safety gates, honest community fix data, and a Fix-vs-Replace calculator on the way.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/diagnose" className="inline-flex min-h-[56px] items-center gap-2 rounded-md bg-primary-600 px-5 py-3 font-semibold text-white hover:bg-primary-700">
            <Search aria-hidden="true" className="h-5 w-5" /> Browse diagnostics <ArrowRight aria-hidden="true" className="h-5 w-5" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="seed-trees-title" className="mt-12">
        <div className="flex items-center gap-2">
          <ShieldCheck aria-hidden="true" className="h-5 w-5 text-diy-700" />
          <h2 id="seed-trees-title" className="text-xl font-semibold text-ink">Start with a diagnostic tree</h2>
        </div>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {diagnosticTrees.map((tree) => (
            <li key={tree.id}>
              <Link href={`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`} className="block h-full rounded-xl border border-line bg-canvas-muted p-5 transition-colors hover:border-primary-500 hover:bg-primary-50">
                <span className="text-sm font-medium text-primary-700">{tree.brand} · {tree.applianceType}</span>
                <span className="mt-2 block font-semibold text-ink">{tree.title}</span>
                <span className="mt-2 block text-sm leading-6 text-ink-soft">{tree.estimatedTimeMinutes} min · {tree.difficulty}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Development status" className="mt-10 rounded-xl border border-line bg-canvas-muted p-5">
        <h2 className="font-semibold text-ink">Built in verification-gated phases</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">The diagnostic engine and source registry are active. Voting, search, the calculator, Workshop Mode, and advertising controls are implemented in later phases; no community statistics are fabricated.</p>
      </section>
    </div>
  );
}
