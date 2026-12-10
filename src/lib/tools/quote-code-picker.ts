import { brandBySlug } from "@/data/catalog";
import { errorCodes, getEntryPath } from "@/data/error-codes";
import { BRAND_DISPLAY, diagnosticTrees } from "@/data/trees";
import type { DiagnosticTree } from "@/types/diagnostic";
import type { CatalogAppliance, ErrorCodeEntry } from "@/types/catalog";
import type { QuoteCodeOption, QuoteCodeSource } from "@/lib/tools/quote-shield";

const applianceByTreeType: Partial<Record<DiagnosticTree["applianceType"], CatalogAppliance>> = {
  washer: "washing-machine",
  dishwasher: "dishwasher",
  dryer: "dryer",
  refrigerator: "refrigerator",
  oven: "oven-range",
  microwave: "microwave",
  air_conditioner: "air-conditioner",
  small_appliance: "small-appliances",
};

const codePattern = /\b[A-Za-z]{1,4}\s*\d{1,4}\b|\b\d{1,4}\s*[A-Za-z]{1,4}\b/g;

function normalizedCode(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function codeTokens(value: string): string[] {
  const tokens = value.match(codePattern) ?? [value];
  return [...new Set(tokens.map(normalizedCode).filter(Boolean))];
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

function sourcesFromCatalog(entry: ErrorCodeEntry, tree?: DiagnosticTree): QuoteCodeSource[] {
  const candidates: QuoteCodeSource[] = [
    { title: entry.source.title, publisher: entry.source.publisher, url: entry.source.url },
    ...(tree?.sources.map(({ title, publisher, url }) => ({ title, publisher, url })) ?? []),
  ];
  const seen = new Set<string>();
  return candidates.filter((source) => {
    if (!source.title.trim() || !source.publisher.trim() || !isHttpsCitation(source.url) || seen.has(source.url)) return false;
    seen.add(source.url);
    return true;
  });
}

function sourcesFromTree(tree: DiagnosticTree): QuoteCodeSource[] {
  const seen = new Set<string>();
  return tree.sources
    .map(({ title, publisher, url }) => ({ title, publisher, url }))
    .filter((source) => {
      if (!source.title.trim() || !source.publisher.trim() || !isHttpsCitation(source.url) || seen.has(source.url)) return false;
      seen.add(source.url);
      return true;
    });
}

function linkedTreeFor(entry: ErrorCodeEntry): DiagnosticTree | undefined {
  if (!entry.linkedTreeSlug) return undefined;
  return diagnosticTrees.find((tree) => tree.id === entry.linkedTreeSlug || tree.slug === entry.linkedTreeSlug);
}

function catalogOption(entry: ErrorCodeEntry): QuoteCodeOption | undefined {
  const href = getEntryPath(entry);
  const sources = sourcesFromCatalog(entry, linkedTreeFor(entry));
  if (!isLocalRoute(href) || sources.length === 0) return undefined;

  return {
    id: entry.id,
    brand: entry.brand,
    brandLabel: brandBySlug(entry.brand)?.name ?? entry.brand,
    appliance: entry.appliance,
    code: entry.code,
    aliases: [...(entry.aliases ?? [])],
    title: entry.title,
    meaning: entry.plainEnglishMeaning,
    href,
    sources,
    ...(entry.likelyCauses.length > 0 ? { expectedFaults: [...entry.likelyCauses] } : {}),
  };
}

function treeOnlyOptions(tree: DiagnosticTree): QuoteCodeOption[] {
  const appliance = applianceByTreeType[tree.applianceType];
  const href = `/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`;
  const sources = sourcesFromTree(tree);
  if (!appliance || !isLocalRoute(href) || sources.length === 0 || !tree.errorCode) return [];

  const codes = [...new Set((tree.errorCode.match(codePattern) ?? []).map((code) => code.replace(/\s+/g, "").toLowerCase()))];
  return codes.map((code) => ({
    id: `tree:${tree.brand}:${appliance}:${normalizedCode(code)}`,
    brand: tree.brand,
    brandLabel: BRAND_DISPLAY[tree.brand] ?? brandBySlug(tree.brand)?.name ?? tree.brand,
    appliance,
    code,
    aliases: [],
    title: tree.title,
    meaning: tree.summary,
    href,
    sources: [...sources],
  }));
}

/** Build the source-backed options on demand for the optional quote code picker. */
export function buildQuoteCodeOptions(): readonly QuoteCodeOption[] {
  const options: QuoteCodeOption[] = [];
  const catalogCodeKeys = new Set<string>();
  const seenCanonicalRecords = new Set<string>();

  for (const entry of errorCodes) {
    const recordKey = `${entry.brand}|${entry.appliance}|${normalizedCode(entry.code)}`;
    if (seenCanonicalRecords.has(recordKey)) continue;
    const option = catalogOption(entry);
    if (!option) continue;
    seenCanonicalRecords.add(recordKey);
    options.push(option);
    for (const code of [entry.code, ...(entry.aliases ?? [])]) {
      for (const token of codeTokens(code)) catalogCodeKeys.add(`${entry.brand}|${entry.appliance}|${token}`);
    }
  }

  const seenTreeCodes = new Set<string>();
  for (const tree of diagnosticTrees) {
    if (!applianceByTreeType[tree.applianceType]) continue;
    for (const option of treeOnlyOptions(tree)) {
      const key = `${option.brand}|${option.appliance}|${normalizedCode(option.code)}`;
      if (catalogCodeKeys.has(key) || seenTreeCodes.has(key)) continue;
      seenTreeCodes.add(key);
      options.push(option);
    }
  }
  return options;
}
