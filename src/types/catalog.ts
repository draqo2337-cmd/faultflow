export const APPLIANCE_CATEGORIES = [
  "washing-machine",
  "dishwasher",
  "refrigerator",
  "dryer",
  "oven-range",
  "microwave",
  "air-conditioner",
  "small-appliances",
] as const;

export type CatalogAppliance = (typeof APPLIANCE_CATEGORIES)[number];
export type CatalogRegion = "American" | "Chinese" | "Korean" | "European";
export type CatalogMarket = "US" | "UK & EU" | "Global";
export type ErrorSeverity = "diy" | "caution" | "pro_only";
export type ModelScopeConfidence = "model_series_cited" | "brand_wide_general";

export interface ApplianceCategoryInfo {
  slug: CatalogAppliance;
  label: string;
  plural: string;
}

export interface BrandInfo {
  slug: string;
  name: string;
  region: CatalogRegion;
  country: string;
  /** Market grouping reflects the regional scope of cited catalog support sources, not complete product availability. */
  marketCoverage: CatalogMarket;
}

export interface ErrorCodeEntry {
  id: string;
  slug: string;
  /** Previously published slugs redirected to this canonical code page. */
  legacySlugs?: string[];
  brand: string;
  region: CatalogRegion;
  appliance: CatalogAppliance;
  code: string;
  /** Alternate spellings explicitly listed by the cited source. */
  aliases?: string[];
  models: string[];
  /** True only when the cited source names actual affected model identifiers/series. */
  modelSeriesVerified: boolean;
  /** Explicit confidence badge reflecting whether the source names model series. */
  modelScopeConfidence: ModelScopeConfidence;
  /** Transparent source-scoped applicability text, not a substitute for model-specific verification. */
  modelScopeNote: string;
  title: string;
  plainEnglishMeaning: string;
  severity: ErrorSeverity;
  likelyCauses: string[];
  safeQuickChecks: string[];
  safetyNote: string;
  linkedTreeSlug: string | null;
  source: {
    title: string;
    publisher: string;
    url: string;
    evidenceNote: string;
  };
}
