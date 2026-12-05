import airConditioner from "./air-conditioner.json";
import dishwasher from "./dishwasher.json";
import dryer from "./dryer.json";
import microwave from "./microwave.json";
import ovenRange from "./oven-range.json";
import refrigerator from "./refrigerator.json";
import smallAppliances from "./small-appliances.json";
import washingMachine from "./washing-machine.json";
import { brandBySlug, brands } from "@/data/catalog";
import type { CatalogAppliance, ErrorCodeEntry, ErrorSeverity } from "@/types/catalog";

const categories: readonly ErrorCodeEntry[][] = [
  washingMachine as ErrorCodeEntry[], dishwasher as ErrorCodeEntry[], refrigerator as ErrorCodeEntry[],
  dryer as ErrorCodeEntry[], ovenRange as ErrorCodeEntry[], microwave as ErrorCodeEntry[],
  airConditioner as ErrorCodeEntry[], smallAppliances as ErrorCodeEntry[],
];

/** Flat index is generated from category-specific JSON so content remains modular and cacheable. */
export const errorCodes: readonly ErrorCodeEntry[] = categories.flat();

export interface ErrorCodeFilters {
  query?: string;
  brand?: string;
  appliance?: CatalogAppliance | "all";
  region?: string | "all";
  severity?: ErrorSeverity | "all";
}

const searchText = new Map<string, string>();
for (const entry of errorCodes) {
  const brandName = brandBySlug(entry.brand)?.name ?? entry.brand;
  searchText.set(entry.id, [entry.code, ...(entry.aliases ?? []), entry.title, entry.plainEnglishMeaning, entry.brand, brandName,
    entry.appliance, entry.region, ...entry.models, ...entry.likelyCauses, ...entry.safeQuickChecks,
    entry.modelScopeNote].join(" ").toLocaleLowerCase());
}

export function filterErrorCodes(filters: ErrorCodeFilters = {}): ErrorCodeEntry[] {
  const query = filters.query?.trim().toLocaleLowerCase() ?? "";
  const queryTokens = query.replace(/[\/]+/g, " ").split(/\s+/).filter(Boolean);
  return errorCodes.filter((entry) => {
    if (filters.brand && filters.brand !== "all" && entry.brand !== filters.brand) return false;
    if (filters.appliance && filters.appliance !== "all" && entry.appliance !== filters.appliance) return false;
    if (filters.region && filters.region !== "all" && entry.region !== filters.region) return false;
    if (filters.severity && filters.severity !== "all" && entry.severity !== filters.severity) return false;
    if (queryTokens.length === 0) return true;
    const haystack = searchText.get(entry.id) ?? "";
    return queryTokens.every((token) => haystack.includes(token));
  });
}

export function findErrorCode(brand: string, slug: string): ErrorCodeEntry | undefined {
  const normalizedBrand = brand.toLowerCase();
  const normalizedSlug = slug.toLowerCase();
  return errorCodes.find((entry) => entry.brand === normalizedBrand && entry.slug === normalizedSlug)
    ?? errorCodes.find((entry) => entry.brand === normalizedBrand && entry.legacySlugs?.includes(normalizedSlug));
}

export function errorCodesForBrand(brand: string): ErrorCodeEntry[] {
  return errorCodes.filter((entry) => entry.brand === brand.toLowerCase());
}

export function brandCounts(): Record<string, { codes: number; verifiedModelSeries: number }> {
  const counts: Record<string, { codes: number; verifiedModelSeries: number }> = Object.fromEntries(
    brands.map((brand) => [brand.slug, { codes: 0, verifiedModelSeries: 0 }]),
  );
  for (const entry of errorCodes) {
    const current = counts[entry.brand] ?? { codes: 0, verifiedModelSeries: 0 };
    current.codes += 1;
    if (entry.modelSeriesVerified) current.verifiedModelSeries += entry.models.length;
    counts[entry.brand] = current;
  }
  return counts;
}

export function getEntryPath(entry: ErrorCodeEntry): string {
  return `/error-codes/${entry.brand}/${entry.slug}`;
}
