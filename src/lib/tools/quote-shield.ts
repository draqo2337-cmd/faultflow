import { applianceCategories } from "@/data/catalog";
import type { CatalogAppliance } from "@/types/catalog";

export interface QuoteCodeSource {
  title: string;
  publisher: string;
  url: string;
}

/** A compact, source-backed code record suitable for quote-review clients. */
export interface QuoteCodeOption {
  /** Stable catalog record id, or a stable tree-derived id for a tree-only code. */
  id: string;
  brand: string;
  brandLabel: string;
  appliance: CatalogAppliance;
  /** Exact code label recorded in the catalog or diagnostic tree. */
  code: string;
  /** Alternate spellings explicitly recorded by the catalog. */
  aliases: string[];
  title: string;
  meaning: string;
  /** Existing local catalog or diagnostic route, never an external link. */
  href: string;
  sources: QuoteCodeSource[];
  /** Catalog-listed possible causes, copied verbatim; not a diagnosis. */
  expectedFaults?: string[];
}

export interface QuoteLineItem {
  description: string;
}

export interface QuoteMismatchFlag {
  description: string;
  message: string;
}

export interface QuoteLineItemAnalysis {
  flags: QuoteMismatchFlag[];
  /** Explanation for abstention or a concise summary when flags are present. */
  message: string;
}

const applianceLabelBySlug = new Map(applianceCategories.map(({ slug, label }) => [slug, label]));
/** Normalize user-facing labels and queries consistently for deterministic search. */
export function normalizeQuoteCodeSearchText(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\b([a-z]{1,4})\s+(\d{1,4})\b/g, "$1$2");
}

function normalizedCode(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isLocalRoute(href: string): boolean {
  return /^\/(?:error-codes|diagnose)\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/i.test(href);
}

function isHttpsCitation(url: string): boolean {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

function searchableLabel(option: QuoteCodeOption): string {
  const applianceLabel = applianceLabelBySlug.get(option.appliance) ?? option.appliance;
  return normalizeQuoteCodeSearchText([
    option.brandLabel,
    option.appliance,
    option.code,
    ...option.aliases,
    applianceLabel,
    option.title,
    option.meaning,
  ].join(" "));
}

/** Filter options by normalized brand/appliance/code/title/meaning labels. */
export function filterQuoteCodeOptions(
  options: readonly QuoteCodeOption[],
  query: string,
): QuoteCodeOption[] {
  const normalizedQuery = normalizeQuoteCodeSearchText(query);
  if (!normalizedQuery) return [...options];
  const compactQuery = normalizedCode(query);
  const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
  return options.filter((option) => {
    const exactCodeMatch = [option.code, ...option.aliases].some((code) => normalizedCode(code) === compactQuery);
    const label = searchableLabel(option);
    return exactCodeMatch || queryTokens.every((token) => label.includes(token));
  });
}

/** Resolve an option by stable id first, then exact code/alias, then normalized label search. */
export function findQuoteCodeOption(
  options: readonly QuoteCodeOption[],
  idOrQuery: string,
): QuoteCodeOption | undefined {
  const exactId = options.find((option) => option.id === idOrQuery);
  if (exactId) return exactId;
  const compactQuery = normalizedCode(idOrQuery);
  const exactCode = options.find((option) => [option.code, ...option.aliases].some((code) => normalizedCode(code) === compactQuery));
  return exactCode ?? filterQuoteCodeOptions(options, idOrQuery)[0];
}

function hasDrainageScope(option: QuoteCodeOption): boolean {
  const text = normalizeQuoteCodeSearchText([option.title, option.meaning, ...(option.expectedFaults ?? [])].join(" "));
  return /\bdrain(?:age|ing)?\b|\bno drain\b|\bnot draining\b|\bwater outlet\b/.test(text);
}

function hasAirflowScope(option: QuoteCodeOption): boolean {
  const text = normalizeQuoteCodeSearchText([option.title, option.meaning, ...(option.expectedFaults ?? [])].join(" "));
  return /\bairflow\b|\bflow sense\b|\bexhaust air\b|\bexhaust restriction\b/.test(text);
}

function hasValidProvenance(option: QuoteCodeOption): boolean {
  return isLocalRoute(option.href) && option.sources.length > 0 && option.sources.every((source) => isHttpsCitation(source.url));
}

/**
 * Flag only the two narrowly supported estimate/code scope conflicts. A flag is
 * a prompt to ask for an explanation, not a finding about the actual failure.
 */
export function analyzeQuoteLineItems(
  option: QuoteCodeOption | null | undefined,
  items: readonly QuoteLineItem[],
): QuoteLineItemAnalysis {
  if (!option || !hasValidProvenance(option)) {
    return {
      flags: [],
      message: "No cited code guide is available for this selection, so no line-item mismatch is assessed.",
    };
  }

  const drainCode = hasDrainageScope(option);
  const lgDryerAirflowCode = option.brand === "lg" && option.appliance === "dryer" && hasAirflowScope(option);
  const flags: QuoteMismatchFlag[] = [];

  for (const item of items) {
    const description = item.description.trim();
    const controlBoard = /\b(?:main\s+)?control\s+board\b|\bcontrol\s+pcb\b/i.test(description);
    const heatingElement = /\bheating\s+element\b|\bheater\s+element\b/i.test(description);
    const unsupportedDrainBoard = drainCode && controlBoard;
    const unsupportedDryerHeater = lgDryerAirflowCode && heatingElement;
    if (!description || (!unsupportedDrainBoard && !unsupportedDryerHeater)) continue;

    const scope = unsupportedDrainBoard ? "drainage" : "airflow";
    flags.push({
      description,
      message: `This item is not supported by the cited code guide alone. The guide describes a ${scope} condition; please ask for a model-specific test or work explanation linking this item to your appliance. Internal/electrical tests should be performed only by a qualified technician.`,
    });
  }

  return {
    flags,
    message: flags.length > 0
      ? `${flags.length} line item${flags.length === 1 ? "" : "s"} may need clarification against the cited code scope; this is not a diagnosis.`
      : "No narrowly defined mismatch was identified. This does not verify the diagnosis or the estimate.",
  };
}

function displayAmount(amount: number, currency: string): string {
  return Number.isFinite(amount) ? `${currency} ${amount.toFixed(2)}` : `${currency} amount not provided`;
}

/** Create a polite model-specific clarification request without asserting technical findings. */
export function buildNegotiationScript(
  option: QuoteCodeOption | null | undefined,
  items: readonly (QuoteLineItem & { amount: number })[],
  currency: string,
  total: number,
): string {
  const codeContext = option && hasValidProvenance(option)
    ? ` I am reviewing the ${option.brandLabel} ${option.code} guide alongside the estimate.`
    : " I am reviewing the estimate and would appreciate a little more detail.";
  const lineItems = items.length > 0
    ? items.map((item) => `- ${item.description.trim() || "Unspecified line item"}: ${displayAmount(item.amount, currency)}`).join("\n")
    : "- No individual line items were provided";

  return `Hello, could you please walk me through this repair estimate?${codeContext}\n\nHere are the line items I have:\n${lineItems}\nTotal: ${displayAmount(total, currency)}\n\nCould you explain how each item relates to my exact model and what model-specific inspection, test, or work supports it? Please also clarify what is included in parts, labor, and any warranty. Any internal or electrical tests should be performed by a qualified technician. Thank you for your help.`;
}
