import { applianceCategories, brands } from "@/data/catalog";
import { REPAIR_FAULTS } from "@/data/repair-benchmarks";
import type { CatalogAppliance } from "@/types/catalog";

/** Supported reporting locations; euro-area reports are tagged with EUR. */
export const REPAIR_COUNTRY_CURRENCIES = {
  US: "USD",
  GB: "GBP",
  AT: "EUR",
  BE: "EUR",
  CY: "EUR",
  DE: "EUR",
  EE: "EUR",
  ES: "EUR",
  FI: "EUR",
  FR: "EUR",
  GR: "EUR",
  HR: "EUR",
  IE: "EUR",
  IT: "EUR",
  LT: "EUR",
  LU: "EUR",
  LV: "EUR",
  MT: "EUR",
  NL: "EUR",
  PT: "EUR",
  SI: "EUR",
  SK: "EUR",
} as const;

export type RepairCountry = keyof typeof REPAIR_COUNTRY_CURRENCIES;
export type RepairCurrency = (typeof REPAIR_COUNTRY_CURRENCIES)[RepairCountry];
export const REPAIR_COUNTRY_CODES = Object.keys(REPAIR_COUNTRY_CURRENCIES) as [RepairCountry, ...RepairCountry[]];
export const REPAIR_CURRENCY_VALUES = ["USD", "GBP", "EUR"] as const;
export const REPAIR_DIY_OR_PRO_VALUES = ["DIY", "PRO"] as const;
export const REPAIR_APPLIANCE_SLUGS = applianceCategories.map(({ slug }) => slug) as [CatalogAppliance, ...CatalogAppliance[]];
export const REPAIR_BRAND_SLUGS = brands.map(({ slug }) => slug) as [string, ...string[]];
export const REPAIR_FAULT_IDS = REPAIR_FAULTS.map(({ id }) => id) as [
  (typeof REPAIR_FAULTS)[number]["id"],
  ...(typeof REPAIR_FAULTS)[number]["id"][],
];

/** A short optional error-code token (not a model number or free-form description). */
export const REPAIR_ERROR_CODE_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,23}$/u;

/** Normalize a city-only label for both querying and scoped deduplication. */
export function normalizeRepairCity(value: string): string {
  return value.trim().replace(/\s+/gu, " ").toLowerCase();
}

/** City labels accept Unicode names and restrained punctuation, never digits or address delimiters. */
export function isRepairCity(value: string): boolean {
  const normalized = normalizeRepairCity(value);
  return normalized.length >= 1
    && normalized.length <= 60
    && /\p{L}/u.test(normalized)
    && /^[\p{L}\p{M} .,'’\-]+$/u.test(normalized);
}

export function isRepairCountryCurrencyPair(country: string, currency: string): boolean {
  return country in REPAIR_COUNTRY_CURRENCIES
    && REPAIR_COUNTRY_CURRENCIES[country as RepairCountry] === currency;
}
