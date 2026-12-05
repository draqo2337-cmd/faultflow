import type { CatalogAppliance } from "@/types/catalog";

export type ModelMarketHint = "US" | "UK/EU" | "Unknown";

export interface ModelNumberGuess {
  brand: string;
  appliance: CatalogAppliance;
  marketHint: ModelMarketHint;
  matchedPrefix: string;
  confidence: "likely";
  marketHintNote: string;
  manufacturerModelUrl?: string;
  manufacturerModelTitle?: string;
}

interface PrefixRule {
  prefix: string;
  brand: string;
  appliance: CatalogAppliance;
}

interface ExactModelHint {
  marketHint: Exclude<ModelMarketHint, "Unknown">;
  note: string;
  url?: string;
  title?: string;
}

/**
 * These are cautious recognizers for the model examples specified for v0.6.0,
 * not manufacturer-defined universal coding standards. Keep the longest-prefix
 * match first and return no guess when the input does not match a known family.
 */
const PREFIX_RULES: readonly PrefixRule[] = [
  { prefix: "WGG", brand: "bosch", appliance: "washing-machine" },
  { prefix: "WF45R", brand: "samsung", appliance: "washing-machine" },
  { prefix: "WM4000", brand: "lg", appliance: "washing-machine" },
  { prefix: "WTW", brand: "whirlpool", appliance: "washing-machine" },
  { prefix: "WCA", brand: "miele", appliance: "washing-machine" },
  { prefix: "L7FEE", brand: "aeg", appliance: "washing-machine" },
];

const EXACT_MODEL_HINTS: Readonly<Record<string, ExactModelHint>> = {
  WGG244A0GB: {
    marketHint: "UK/EU",
    note: "The GB suffix is a format clue for a UK-oriented variant; this exact model was not confirmed on an official Bosch product page.",
  },
  WF45R6100AW: {
    marketHint: "US",
    note: "The exact model is listed on Samsung's U.S. support site; this is a market hint, not proof of compatibility for a particular fault code.",
    url: "https://www.samsung.com/us/support/model/WF45R6100AW/US/",
    title: "WF45R6100AW/US support",
  },
  WM4000HWA: {
    marketHint: "US",
    note: "The exact model is listed on LG's U.S. support site; verify regional variant and manual before applying guidance.",
    url: "https://www.lg.com/us/support/product/lg-WM4000HWA",
    title: "WM4000HWA support",
  },
  WTW5000DW: {
    marketHint: "US",
    note: "The exact model is listed on Whirlpool's U.S. Owner's Center; verify the unit's rating plate and manual.",
    url: "https://www.whirlpool.com/owners-center-pdp.WTW5000DW.html",
    title: "WTW5000DW Owner's Center",
  },
  WCA030: {
    marketHint: "UK/EU",
    note: "The exact model appears on Miele's U.K. product page; regional availability can vary.",
    url: "https://www.miele.co.uk/product/11614250/w1-front-loader-washing-machine-wca030-wcs-active",
    title: "WCA030 WCS Active product information",
  },
  L7FEE845R: {
    marketHint: "UK/EU",
    note: "The exact model is listed on AEG's U.K. model page; verify the unit's PNC and regional manual.",
    url: "https://shop.aeg.co.uk/model/m/L7FEE845R",
    title: "Model L7FEE845R - AEG",
  },
};

/** Uppercase and remove separators commonly used when copying a model label. */
export function normalizeModelNumber(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/**
 * Return a likely brand/category hint only for supported prefixes. Market hints
 * are supplied only for the six listed examples. This parser is not a substitute
 * for the rating plate, exact manual, or manufacturer confirmation.
 */
export function decodeModelNumber(value: string): ModelNumberGuess | undefined {
  const normalized = normalizeModelNumber(value);
  if (!normalized) return undefined;

  const rule = [...PREFIX_RULES]
    .sort((left, right) => right.prefix.length - left.prefix.length)
    .find((candidate) => normalized.startsWith(candidate.prefix));
  if (!rule) return undefined;

  const exactHint = EXACT_MODEL_HINTS[normalized];
  const inferredBoschMarket = rule.brand === "bosch" && normalized.endsWith("GB");
  const marketHint = exactHint?.marketHint ?? (inferredBoschMarket ? "UK/EU" : "Unknown");
  const marketHintNote = exactHint?.note ?? (inferredBoschMarket
    ? "The GB suffix suggests a UK-oriented variant; no exact-model Bosch product page was confirmed."
    : "No market is inferred from this prefix alone; check the rating plate and the manufacturer site for your region.");

  return {
    brand: rule.brand,
    appliance: rule.appliance,
    marketHint,
    matchedPrefix: rule.prefix,
    confidence: "likely",
    marketHintNote,
    ...(exactHint?.url ? { manufacturerModelUrl: exactHint.url } : {}),
    ...(exactHint?.title ? { manufacturerModelTitle: exactHint.title } : {}),
  };
}
