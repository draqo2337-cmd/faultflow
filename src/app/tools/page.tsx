import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  ChevronRight,
  CircleDollarSign,
  House,
  Lightbulb,
  Search,
  Scale,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "Free Appliance Tools and Calculators",
  description:
    "Browse FaultFlow's free appliance tools: source-constrained symptom helper, model-number finder, blink-code counter, warranty email helper, repair quote checker, and cost calculators.",
  alternates: { canonical: "/tools" },
  ...socialMetadata({
    path: "/tools",
    title: "Free Appliance Tools and Calculators | FaultFlow",
    description: "Practical helpers for matching symptoms to cited appliance sources, finding model numbers, checking fault codes, preparing warranty questions, and reviewing repair quotes.",
    imagePath: "/tools/opengraph-image",
  }),
};

interface ToolCard {
  href: string;
  title: string;
  description: string;
  category: string;
  icon: LucideIcon;
}

const TOOL_CARDS: readonly ToolCard[] = [
  {
    href: "/tools/triage-helper",
    title: "Source-constrained symptom helper",
    description: "Describe a fault in everyday language and match only existing cited codes and interactive diagnostics; it abstains rather than guessing.",
    category: "Cited fault helper",
    icon: Search,
  },
  {
    href: "/tools/model-finder",
    title: "Model number and rating-plate finder",
    description: "Find sourced label locations, get a cautious model-prefix hint, and open related brand or code guides.",
    category: "Model helper",
    icon: Search,
  },
  {
    href: "/tools/blink-counter",
    title: "Blink-code counter",
    description: "Tap once for each indicator-light flash, then check whether a sourced match is available for the selected appliance.",
    category: "Fault-code helper",
    icon: Lightbulb,
  },
  {
    href: "/tools/warranty-rights",
    title: "Warranty rights and claim email",
    description: "Review general regional warranty guidance and prepare a polite, copy-ready message for the manufacturer.",
    category: "Consumer guide",
    icon: Scale,
  },
  {
    href: "/tools/quote-check",
    title: "Repair quote reality check",
    description: "Compare a technician's quote with cited guide ranges, see the scope notes, and prepare questions to ask.",
    category: "Cost guide",
    icon: CircleDollarSign,
  },
  {
    href: "/my-appliances",
    title: "My home appliances passport",
    description: "Keep appliance details on this device, track maintenance reminders, and export or import a JSON backup.",
    category: "Private inventory",
    icon: House,
  },
  {
    href: "/tools/energy-waste",
    title: "Hidden Energy Waste estimator",
    description: "Explore an illustrative extra-kWh and cost estimate for a selected appliance condition and electricity rate.",
    category: "Energy estimate",
    icon: Zap,
  },
  {
    href: "/fix-or-replace",
    title: "Fix or replace? calculator",
    description: "Compare estimated repair and replacement costs over five years, with the assumptions shown alongside the result.",
    category: "Decision calculator",
    icon: Calculator,
  },
];

export default function ToolsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Tools", path: "/tools" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "FaultFlow appliance tools",
          itemListElement: TOOL_CARDS.map((tool, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: tool.title,
            item: absoluteUrl(tool.href),
          })),
        }}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          <li>
            <Link href="/" className="inline-flex min-h-9 items-center hover:text-primary-700">
              Home
            </Link>
          </li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="text-ink">Tools</li>
        </ol>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
          Free, practical appliance helpers
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Tools for appliance owners
        </h1>
        <p className="mt-3 leading-7 text-ink-soft">
          Find a useful next step: count a blink pattern, organize model details, prepare warranty questions, compare a repair quote, or estimate the cost of keeping versus replacing an appliance.
        </p>
      </header>

      <section aria-label="All FaultFlow tools" className="mt-8">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOL_CARDS.map((tool) => {
            const Icon = tool.icon;
            return (
              <li key={tool.href}>
                <Link
                  href={tool.href}
                  className="group flex min-h-60 h-full flex-col rounded-xl border border-line bg-canvas p-5 transition-colors hover:border-primary-500 hover:bg-canvas-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-line px-2.5 py-1 text-xs font-medium text-ink-soft">
                      {tool.category}
                    </span>
                  </div>
                  <h2 className="mt-5 text-lg font-semibold text-ink">{tool.title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-6 text-ink-soft">{tool.description}</p>
                  <span className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-700">
                    Open tool <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="mt-8 rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">
        The appliance passport is stored locally in this browser; the other tools use static guidance and on-device calculations. Estimates are educational starting points, not guarantees. Warranty information is not legal advice, and repair prices vary by model and region.
      </aside>
    </div>
  );
}
