import type { Metadata } from "next";
import Link from "next/link";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "About FaultFlow",
  description: "Learn what FaultFlow offers, how its appliance guidance is sourced, and what it cannot replace.",
  alternates: { canonical: "/about" },
  ...socialMetadata({
    path: "/about",
    title: "About FaultFlow | FaultFlow",
    description: "Learn what FaultFlow offers, how its appliance guidance is sourced, and what it cannot replace.",
  }),
};

export default function AboutPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm font-semibold text-primary-700">About</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Practical appliance guidance, with limits made clear</h1>
        <p className="mt-4 text-lg leading-7 text-ink-soft">
          FaultFlow helps appliance owners understand error codes, work through safe first checks, and decide what information to take to a qualified repair professional.
        </p>
      </header>

      <div className="mt-8 space-y-7 leading-7 text-ink-soft">
        <section aria-labelledby="about-purpose">
          <h2 id="about-purpose" className="text-xl font-semibold text-ink">What you will find here</h2>
          <p className="mt-2">The site brings together appliance error-code references, guided diagnostic paths, and planning tools for repair quotes, warranty questions, energy use, and replacement decisions. Where a manufacturer document is cited, it is linked so you can check the source and its model scope.</p>
        </section>
        <section aria-labelledby="about-trust">
          <h2 id="about-trust" className="text-xl font-semibold text-ink">How we approach trust</h2>
          <p className="mt-2">A public-document check is not the same as a technician approving every step for every model. FaultFlow labels review limits, keeps fix-rate percentages hidden until the minimum sample is reached, and describes community reports as owner-submitted results—not human-verified repairs.</p>
        </section>
        <section aria-labelledby="about-limits">
          <h2 id="about-limits" className="text-xl font-semibold text-ink">What FaultFlow is not</h2>
          <p className="mt-2">FaultFlow is an informational planning aid, not a diagnosis, repair guarantee, or substitute for the exact model manual or a qualified professional. It does not authorize hazardous work. Stop and seek professional help when a task involves gas, refrigerant, mains voltage, or any condition that feels unsafe.</p>
        </section>
      </div>

      <nav aria-label="About FaultFlow links" className="mt-8 flex flex-wrap gap-4 text-sm font-semibold">
        <Link href="/how-it-works" className="text-primary-700 underline underline-offset-2">How it works</Link>
        <Link href="/diagnose" className="text-primary-700 underline underline-offset-2">Browse diagnostics</Link>
        <Link href="/contact" className="text-primary-700 underline underline-offset-2">Contact FaultFlow</Link>
      </nav>
    </article>
  );
}
