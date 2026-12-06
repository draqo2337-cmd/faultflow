import { APPLIANCE_DISPLAY, BRAND_DISPLAY, diagnosticTrees } from "@/data/trees";
import {
  toSearchableTree,
  type SearchableBrand,
  type SearchableItem,
  type SearchableTool,
  type SearchableTree,
} from "@/lib/search/trees";
import { errorCodes, getEntryPath } from "@/data/error-codes";
import { brandBySlug, brands, categoryBySlug, diagnosticAppliance } from "@/data/catalog";

/**
 * Flat, serializable search index for navigation, search, and filtering.
 * Server Components pass this to client components so the browser never
 * receives the full diagnostic node graphs.
 */
export const searchIndex: readonly SearchableTree[] = diagnosticTrees.map((tree) =>
  toSearchableTree(
    tree,
    BRAND_DISPLAY[tree.brand] ?? tree.brand,
    APPLIANCE_DISPLAY[tree.applianceType] ?? tree.applianceType,
    errorCodes
      .filter((entry) => entry.linkedTreeSlug === tree.slug
        && (entry.brand === tree.brand || tree.brandAliases?.includes(entry.brand)))
      .flatMap((entry) => [entry.code, ...(entry.aliases ?? [])]),
  ),
);

const brandSearchIndex: readonly SearchableBrand[] = brands.map((brand) => {
  const brandCodes = errorCodes.filter((entry) => entry.brand === brand.slug);
  const brandTrees = diagnosticTrees.filter((tree) =>
    tree.brand === brand.slug || tree.brandAliases?.includes(brand.slug),
  );
  return {
    kind: "brand",
    id: `brand-${brand.slug}`,
    href: `/diagnose/${brand.slug}`,
    title: `${brand.name} appliance diagnostics`,
    summary: `Browse ${brandCodes.length} sourced code entries and ${brandTrees.length} interactive diagnostic trees. Coverage depends on model and region.`,
    symptomKeywords: [brand.name, brand.slug, brand.region, brand.country, "brand diagnostics", "error codes"],
    brand: brand.slug,
    brandLabel: brand.name,
  };
});

const toolSearchIndex: readonly SearchableTool[] = [
  {
    kind: "tool",
    id: "tools-hub",
    href: "/tools",
    title: "Appliance tools directory",
    summary: "Browse FaultFlow's free appliance utilities, calculators, local passport, and guides.",
    symptomKeywords: ["tools", "utilities", "homeowner", "appliance helper", "tool directory"],
  },
  {
    kind: "tool",
    id: "blink-code-counter",
    href: "/tools/blink-counter",
    title: "Appliance LED blink-code counter",
    summary: "Count repeating indicator-light flashes and check for a match in cited manufacturer references.",
    symptomKeywords: ["blink", "blinks", "flashes", "led", "light pattern", "blink counter"],
  },
  {
    kind: "tool",
    id: "model-finder",
    href: "/tools/model-finder",
    title: "Appliance model number and rating-plate finder",
    summary: "Find manufacturer-published label locations, decode cautious model-prefix hints, and open brand and code guides.",
    symptomKeywords: ["model number", "rating plate", "serial label", "E-Nr", "where is my model number", "model finder"],
  },
  {
    kind: "tool",
    id: "warranty-rights",
    href: "/tools/warranty-rights",
    title: "Warranty rights and claim email helper",
    summary: "Review general regional warranty guidance and prepare a polite manufacturer support email.",
    symptomKeywords: ["warranty", "consumer rights", "right to repair", "claim", "email", "coverage"],
  },
  {
    kind: "tool",
    id: "quote-shield",
    href: "/tools/quote-check",
    title: "Appliance repair Quote Shield",
    summary: "Review itemized repair estimates with cited guide ranges, source-backed code context, and a polite clarification script.",
    symptomKeywords: ["repair quote", "cost", "technician", "overcharged", "price check", "second opinion"],
  },
  {
    kind: "tool",
    id: "appliance-passport",
    href: "/my-appliances",
    title: "My home appliances passport",
    summary: "Keep appliance models and purchase dates locally, track maintenance, and export a JSON backup.",
    symptomKeywords: ["passport", "inventory", "model number", "maintenance", "local storage", "backup"],
  },
  {
    kind: "tool",
    id: "energy-waste-estimator",
    href: "/tools/energy-waste",
    title: "Hidden energy waste estimator",
    summary: "Estimate extra appliance electricity use and cost from a selected condition and local rate.",
    symptomKeywords: ["energy waste", "electricity", "kwh", "tariff", "power cost", "efficiency"],
  },
  {
    kind: "tool",
    id: "fix-or-replace-calculator",
    href: "/fix-or-replace",
    title: "Fix or replace appliance cost calculator",
    summary: "Compare estimated repair and replacement costs over five years using transparent assumptions.",
    symptomKeywords: ["calculator", "replace", "repair cost", "five year", "decision", "replacement"],
  },
];

/** Search palette entries remain flat: no diagnostic graphs or full catalog records are sent to the browser. */
export const globalSearchIndex: readonly SearchableItem[] = [
  ...searchIndex,
  ...toolSearchIndex,
  ...brandSearchIndex,
  ...errorCodes.map((entry): SearchableTree => ({
    kind: "error-code",
    id: entry.id,
    href: getEntryPath(entry),
    brand: entry.brand,
    brandLabel: brandBySlug(entry.brand)?.name ?? entry.brand,
    applianceType: diagnosticAppliance(entry.appliance),
    applianceLabel: categoryBySlug(entry.appliance)?.label ?? entry.appliance,
    title: `${entry.code}${entry.aliases?.length ? ` (also ${entry.aliases.join(", ")})` : ""} — ${entry.title}`,
    summary: `${entry.plainEnglishMeaning} ${entry.aliases?.join(" ") ?? ""} ${entry.models.join(" ")} ${entry.modelScopeNote}`,
    errorCode: entry.code,
    errorCodeAliases: entry.aliases ?? [],
    symptomKeywords: [...entry.likelyCauses, ...entry.safeQuickChecks],
    difficulty: "easy",
    estimatedTimeMinutes: 0,
    verificationStatus: "needs_review",
  })),
];
