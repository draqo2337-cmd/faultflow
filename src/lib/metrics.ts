import { applianceCategories, brands, diagnosticAppliance } from "@/data/catalog";
import { errorCodes } from "@/data/error-codes";
import { diagnosticTrees } from "@/data/trees";

/** Canonical metadata for the featured safety and discovery routes. */
export const FEATURED_PUBLIC_ROUTES = [
  {
    id: "tools-hub",
    href: "/tools",
    title: "Appliance tools directory",
    summary: "Browse FaultFlow's free appliance utilities, calculators, local passport, and guides.",
    symptomKeywords: ["tools", "utilities", "homeowner", "appliance helper", "tool directory"],
    changeFrequency: "weekly",
    priority: 0.8,
  },
  {
    id: "emergency-mode",
    href: "/emergency",
    title: "Appliance emergency safety mode",
    summary: "Review immediate, non-invasive steps for appliance leaks, smoke, gas smells, and electrical hazards.",
    symptomKeywords: ["emergency", "leak", "flood", "smoke", "burning smell", "gas smell", "sparks", "electrical hazard"],
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    id: "source-constrained-helper",
    href: "/tools/triage-helper",
    title: "Source-constrained appliance symptom helper",
    summary: "Describe an appliance fault and match only existing cited codes and interactive diagnostics; unsupported cases abstain.",
    symptomKeywords: ["triage", "symptom helper", "describe fault", "diagnostic helper", "cited guide", "appliance symptoms"],
    changeFrequency: "monthly",
    priority: 0.8,
  },
] as const;

export interface SiteMetrics {
  interactiveTrees: number;
  errorCodeEntries: number;
  brandsListed: number;
  categoriesCovered: number;
  featuredExperiencePages: number;
  /** Number of tree-to-source citation entries with a public URL; duplicate URLs across trees count separately. */
  linkedSources: number;
}

/**
 * The single source of truth for counts shown across FaultFlow's public pages.
 * linkedSources counts linked citations, not unique URLs or distinct documents.
 */
export function getSiteMetrics(): SiteMetrics {
  const categoriesCovered = applianceCategories.filter((category) =>
    errorCodes.some((entry) => entry.appliance === category.slug)
      || diagnosticTrees.some((tree) => tree.applianceType === diagnosticAppliance(category.slug)),
  ).length;

  return {
    interactiveTrees: diagnosticTrees.length,
    errorCodeEntries: errorCodes.length,
    brandsListed: brands.length,
    categoriesCovered,
    featuredExperiencePages: FEATURED_PUBLIC_ROUTES.length,
    linkedSources: diagnosticTrees.reduce(
      (total, tree) => total + tree.sources.filter((source) => source.url.length > 0).length,
      0,
    ),
  };
}
