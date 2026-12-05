import { applianceCategories, brandBySlug } from "@/data/catalog";
import type { CatalogAppliance, ErrorSeverity } from "@/types/catalog";

export const BLINK_CODE_BRAND_SLUGS = [
  "whirlpool",
  "ge",
  "bosch",
  "lg",
  "samsung",
  "haier",
  "midea",
  "gree",
] as const;

export type BlinkCodeBrand = (typeof BLINK_CODE_BRAND_SLUGS)[number];

export interface BlinkCodeEntry {
  brand: BlinkCodeBrand;
  appliance: CatalogAppliance;
  blinkCount: number;
  indicator: string;
  code: string;
  meaning: string;
  severity: ErrorSeverity;
  modelScopeNote: string;
  source: {
    title: string;
    publisher: string;
    url: string;
    evidenceNote: string;
  };
  faultflowHref: string;
}

export const blinkCodeBrandOptions = BLINK_CODE_BRAND_SLUGS.map((slug) => ({
  slug,
  label: brandBySlug(slug)?.name ?? slug,
}));

export const blinkCodeApplianceOptions = applianceCategories;

/**
 * Only add a mapping when an authoritative manufacturer source explicitly ties
 * a counted blink pattern to a code and an exact FaultFlow destination exists.
 * Display codes and generic flashing lights are not sufficient evidence.
 * Empty combinations intentionally stay unknown.
 */
export const blinkCodeEntries: readonly BlinkCodeEntry[] = [
  {
    brand: "lg",
    appliance: "air-conditioner",
    blinkCount: 1,
    indicator: "LED1 (heating LED)",
    code: "CH01",
    meaning: "In the cited LG AC table, code 1 indicates that the indoor return-air thermistor is disconnected or shorted.",
    severity: "pro_only",
    modelScopeNote: "LG North American single/multi-split AC source scope; this mapping uses LED1 (heating LED). The source does not name exact model series, so confirm the indicator scheme and code in your model’s manual.",
    source: {
      title: "Single / Multi-Split Air Conditioner Error Codes",
      publisher: "LG Support Canada",
      url: "https://www.lg.com/ca_en/support/product-support/troubleshoot/help-library/cs-CT30000386-20153289364119/",
      evidenceNote: "The table pairs error 1 with LED1 (heating LED) blinking 1 time and describes a disconnected or shorted indoor return-air thermistor.",
    },
    faultflowHref: "/error-codes/lg/ch01",
  },
  {
    brand: "lg",
    appliance: "air-conditioner",
    blinkCount: 2,
    indicator: "LED1 (heating LED)",
    code: "CH02",
    meaning: "In the cited LG AC table, code 2 indicates that the indoor inlet-pipe thermistor is disconnected or shorted.",
    severity: "pro_only",
    modelScopeNote: "LG North American single/multi-split AC source scope; this mapping uses LED1 (heating LED). The source does not name exact model series, so confirm the indicator scheme and code in your model’s manual.",
    source: {
      title: "Single / Multi-Split Air Conditioner Error Codes",
      publisher: "LG Support Canada",
      url: "https://www.lg.com/ca_en/support/product-support/troubleshoot/help-library/cs-CT30000386-20153289364119/",
      evidenceNote: "The table pairs error 2 with LED1 (heating LED) blinking 2 times and describes a disconnected or shorted indoor inlet-pipe thermistor.",
    },
    faultflowHref: "/error-codes/lg/ch02",
  },
  {
    brand: "lg",
    appliance: "air-conditioner",
    blinkCount: 6,
    indicator: "LED1 (heating LED)",
    code: "CH06",
    meaning: "In the cited LG AC table, code 6 indicates that the indoor outlet-pipe thermistor is disconnected or shorted.",
    severity: "pro_only",
    modelScopeNote: "LG North American single/multi-split AC source scope; this mapping uses LED1 (heating LED). The source does not name exact model series, so confirm the indicator scheme and code in your model’s manual.",
    source: {
      title: "Single / Multi-Split Air Conditioner Error Codes",
      publisher: "LG Support Canada",
      url: "https://www.lg.com/ca_en/support/product-support/troubleshoot/help-library/cs-CT30000386-20153289364119/",
      evidenceNote: "The table pairs error 6 with LED1 (heating LED) blinking 6 times and describes a disconnected or shorted indoor outlet-pipe thermistor.",
    },
    faultflowHref: "/error-codes/lg/ch06",
  },
];

export function findBlinkCode(
  brand: string,
  appliance: CatalogAppliance,
  blinkCount: number,
  indicator?: string,
): BlinkCodeEntry | undefined {
  return blinkCodeEntries.find(
    (entry) =>
      entry.brand === brand &&
      entry.appliance === appliance &&
      entry.blinkCount === blinkCount &&
      (indicator === undefined || entry.indicator === indicator),
  );
}
