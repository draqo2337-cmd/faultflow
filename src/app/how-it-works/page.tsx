import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  ExternalLink,
  EyeOff,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { MIN_REPORTS_FOR_STATS } from "@/lib/diagnostics/stats";
import { breadcrumbJsonLd } from "@/lib/seo";
import { SITE_VERSION, VERIFICATION_TODO_URL } from "@/lib/site";
import { SiteMetricsSummary } from "@/components/layout/SiteMetricsSummary";
import { getSiteMetrics } from "@/lib/metrics";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "How FaultFlow works",
  description:
    "The methodology behind FaultFlow: safety gates, source verification, honest community statistics, privacy by default, and what is still pending human review.",
  alternates: { canonical: "/how-it-works" },
  ...socialMetadata({
    path: "/how-it-works",
    title: "How FaultFlow works | FaultFlow",
    description: "Safety gates, source verification, and honest community statistics — explained.",
    imagePath: "/how-it-works/opengraph-image",
  }),
};

const STEPS = [
  {
    icon: Wrench,
    title: "1. Describe the fault",
    body: "Choose the brand, appliance, and symptom or error code. Each tree starts from the officially documented meaning of that code where one exists.",
  },
  {
    icon: ShieldCheck,
    title: "2. Clear the safety gate",
    body: "A checklist appears before a step that involves opening or moving the appliance or reaching inside it. Safe observations can come first.",
  },
  {
    icon: BookOpen,
    title: "3. Work one step at a time",
    body: "Each screen asks one clear Yes/No question, explains the check, and points to a safe next step or a qualified professional.",
  },
];

const BADGES = [
  {
    label: "Verified sources",
    className: "bg-diy-100 text-diy-800",
    body: "The linked public manufacturer document was checked for the cited topic. This does not mean a technician has approved the whole tree or every model.",
  },
  {
    label: "Pending technical review",
    className: "bg-safety-100 text-safety-900",
    body: "The tree still needs a technician to compare its advice with exact model documentation. Treat it as a planning aid, not confirmed model-specific guidance.",
  },
];

const NOT_DONE = [
  "No diagnosis is presented as a guarantee. A tree narrows likely causes; it does not replace hands-on testing.",
  "No repair statistics, testimonials, or success rates are invented. Community percentages stay hidden below the reporting threshold.",
  "No ads or third-party trackers load by default. Analytics only loads if a site operator explicitly configures a privacy-first domain.",
  "No gas, sealed-refrigerant, or mains-voltage work is ever presented as DIY. Those paths end in a professional hand-off.",
];

export default function HowItWorksPage() {
  const metrics = getSiteMetrics();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "How it works", path: "/how-it-works" },
        ])}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li><Link href="/" className="hover:text-primary-700">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">How it works</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">How FaultFlow works</h1>
        <p className="mt-3 leading-7 text-ink-soft">
          FaultFlow is built around one rule: a confident answer is better than a fast guess. Here is
          exactly how the trees, sources, safety gates, and community numbers fit together.
        </p>
      </header>

      <SiteMetricsSummary metrics={metrics} className="mt-6" />

      <section aria-labelledby="steps-title" className="mt-10">
        <h2 id="steps-title" className="text-2xl font-semibold tracking-tight text-ink">
          From symptom to decision
        </h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.title} className="rounded-xl border border-line bg-canvas p-5">
              <step.icon aria-hidden="true" className="h-6 w-6 text-primary-600" />
              <h3 className="mt-3 font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="badges-title" className="mt-12">
        <h2 id="badges-title" className="text-2xl font-semibold tracking-tight text-ink">
          What the badges mean
        </h2>
        <p className="mt-2 max-w-3xl leading-7 text-ink-soft">
          Across the current tree registry, {metrics.linkedSources} linked source references are available. This counts citation entries, not unique documents; the same source may be cited by more than one tree.
        </p>
        <dl className="mt-5 grid gap-4 md:grid-cols-2">
          {BADGES.map((badge) => (
            <div key={badge.label} className="rounded-xl border border-line bg-canvas p-5">
              <dt>
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}>
                  {badge.label}
                </span>
              </dt>
              <dd className="mt-3 text-sm leading-6 text-ink-soft">{badge.body}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm leading-6 text-ink-soft">
          The full, per-model sign-off checklist lives in the{" "}
          <a href={VERIFICATION_TODO_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-700 hover:underline">
            verification TODO <ExternalLink aria-hidden="true" className="inline h-3.5 w-3.5" />
          </a>
          . Nothing is promoted to “verified” on the basis of a forum post or a search snippet.
        </p>
      </section>

      <section aria-labelledby="review-stages-title" className="mt-12">
        <h2 id="review-stages-title" className="text-2xl font-semibold tracking-tight text-ink">How a tree is reviewed</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          <li className="rounded-xl border border-line bg-canvas p-5">
            <h3 className="font-semibold text-ink">1. Draft</h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">A draft is structured and safety-checked, but it is not presented as a technician-approved repair procedure.</p>
          </li>
          <li className="rounded-xl border border-line bg-canvas p-5">
            <h3 className="font-semibold text-ink">2. Public-document review</h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">Claims are checked against linked public manufacturer documents. The page shows when that check was last made.</p>
          </li>
          <li className="rounded-xl border border-line bg-canvas p-5">
            <h3 className="font-semibold text-ink">3. Human technician verified</h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">Only after a technician checks the advice against exact model documentation can a tree be marked verified. The record must include the reviewer&rsquo;s name and review date.</p>
          </li>
        </ol>
      </section>

      <section aria-labelledby="safety-title" className="mt-12">
        <h2 id="safety-title" className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-ink">
          <TriangleAlert aria-hidden="true" className="h-6 w-6 text-safety-700" />
          Safety comes before diagnosis
        </h2>
        <p className="mt-2 max-w-3xl leading-7 text-ink-soft">
          A diagnostic tree is only useful if it is safe to follow. A checklist comes before internal or hazardous work. Paths that involve live mains circuits, gas, or sealed refrigerant systems always end at a licensed professional with a brief of what you have already checked.
        </p>
        <div className="mt-4 rounded-xl border border-safety-300 bg-safety-50 p-5 text-sm leading-6 text-ink">
          Unplug appliances before opening panels, let hot water cool, and never probe a circuit while
          it is connected to power. If anything feels beyond your comfort or tools, stop and call a
          technician — that is a valid result, not a failure.
        </div>
      </section>

      <section aria-labelledby="community-title" className="mt-12">
        <h2 id="community-title" className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-ink">
          <Sparkles aria-hidden="true" className="h-6 w-6 text-primary-600" />
          Community numbers are earned, not assumed
        </h2>
        <p className="mt-2 max-w-3xl leading-7 text-ink-soft">
          At the end of a diagnostic path you can report whether the fix worked and what it cost.
          Be among the first to report — percentages unlock at {MIN_REPORTS_FOR_STATS} verified
          community reports. “Verified” means valid, deduplicated submissions; it does not mean human
          technician verification. Above the threshold the UI also shows a confidence band and flags
          any resolution where more than half of owners still report the fault.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { label: `${MIN_REPORTS_FOR_STATS} reports`, body: "Minimum before any fix-rate percentage appears." },
            { label: "30 reports", body: "Moves from low to moderate confidence." },
            { label: "100 reports", body: "Moves to high confidence." },
          ].map((item) => (
            <li key={item.label} className="rounded-lg border border-line bg-canvas-muted p-4">
              <p className="font-mono text-sm font-semibold text-ink">{item.label}</p>
              <p className="mt-1 text-sm leading-6 text-ink-soft">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="privacy-title" className="mt-12">
        <h2 id="privacy-title" className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-ink">
          <EyeOff aria-hidden="true" className="h-6 w-6 text-primary-600" />
          Privacy by default
        </h2>
        <p className="mt-2 max-w-3xl leading-7 text-ink-soft">
          FaultFlow needs no account. Votes use a first-party browser cookie and salted, one-way hashes
          to discourage duplicate submissions; raw IP addresses are not written to the vote tables.
          Browser preferences stay on your device. Advertising is disabled by default, and analytics
          only loads if the operator configures a privacy-first provider. See the{" "}
          <Link href="/privacy-policy" className="font-semibold text-primary-700 underline underline-offset-2">privacy policy</Link>{" "}
          for the details.
        </p>
      </section>

      <section aria-labelledby="limits-title" className="mt-12">
        <h2 id="limits-title" className="text-2xl font-semibold tracking-tight text-ink">
          What FaultFlow does not do
        </h2>
        <ul className="mt-4 space-y-3">
          {NOT_DONE.map((item) => (
            <li key={item} className="flex gap-3 text-sm leading-6 text-ink-soft">
              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="corrections-title" className="mt-12 rounded-2xl border border-line bg-canvas-muted p-6 sm:p-8">
        <h2 id="corrections-title" className="text-2xl font-semibold tracking-tight text-ink">
          Found something wrong?
        </h2>
        <p className="mt-2 max-w-2xl leading-7 text-ink-soft">
          Manufacturer procedures change, and a model prefix can be wrong. If a step does not match
          your machine, tell us — a correction is more valuable than a quiet workaround.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-md bg-action px-5 font-semibold text-white hover:bg-action-hover"
          >
            Report a content issue
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
          <Link
            href="/diagnose"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-md border border-line bg-canvas px-5 font-semibold text-ink hover:border-primary-500 hover:bg-primary-50"
          >
            Browse diagnostics
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </section>
      <p className="mt-6 text-xs text-ink-soft">Methodology page version {SITE_VERSION}.</p>
    </div>
  );
}
