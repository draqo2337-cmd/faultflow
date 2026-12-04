import Link from "next/link";
import { ArrowRight, Home } from "lucide-react";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { diagnosticTrees } from "@/data/trees";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Diagnostic page not found
      </h1>
      <p className="mt-4 max-w-2xl leading-7 text-ink-soft">
        That brand, appliance, or diagnostic tree is not in the verified registry. Try searching, or
        start from one of the published trees below.
      </p>

      <div className="mt-6 max-w-xl">
        <SearchTrigger label="Search for your fault, brand, or error code" />
      </div>

      <h2 className="mt-10 text-lg font-semibold text-ink">Published diagnostics</h2>
      <ul className="mt-3 space-y-2">
        {diagnosticTrees.map((tree) => (
          <li key={tree.id}>
            <Link
              href={`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`}
              className="flex min-h-[52px] items-center justify-between gap-3 rounded-lg border border-line bg-canvas px-4 py-3 text-ink hover:border-primary-500 hover:bg-primary-50"
            >
              <span className="font-medium">{tree.title}</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600" />
            </Link>
          </li>
        ))}
      </ul>

      <Link
        href="/"
        className="mt-8 inline-flex min-h-[52px] items-center gap-2 rounded-md bg-action px-5 font-semibold text-white hover:bg-action-hover"
      >
        <Home aria-hidden="true" className="h-5 w-5" />
        Back to the homepage
      </Link>
    </div>
  );
}
