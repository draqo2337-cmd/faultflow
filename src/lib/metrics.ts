import { applianceCategories, brands, diagnosticAppliance } from "@/data/catalog";
import { errorCodes } from "@/data/error-codes";
import { diagnosticTrees } from "@/data/trees";

export interface SiteMetrics {
  interactiveTrees: number;
  errorCodeEntries: number;
  brandsListed: number;
  categoriesCovered: number;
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
    linkedSources: diagnosticTrees.reduce(
      (total, tree) => total + tree.sources.filter((source) => source.url.length > 0).length,
      0,
    ),
  };
}
