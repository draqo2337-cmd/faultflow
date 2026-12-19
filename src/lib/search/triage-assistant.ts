import { normalizeErrorCode, normalizeSearchPhrase, splitErrorCodeValues, SYMPTOM_SYNONYMS } from "@/lib/search/synonyms";
import type { ApplianceType } from "@/types/diagnostic";
import type { CatalogAppliance } from "@/types/catalog";
import type { VerificationStatus } from "@/types/diagnostic";

export interface TriageSource {
  title: string;
  publisher: string;
  url: string;
  verificationStatus: VerificationStatus;
}

export interface TriageCodeSource {
  title: string;
  publisher: string;
  url: string;
}

export interface TriageBrand {
  slug: string;
  name: string;
  aliases: readonly string[];
}

export interface TriageAppliance {
  slug: CatalogAppliance;
  label: string;
  aliases: readonly string[];
}

export interface TriageTreeRecord {
  id: string;
  href: string;
  brand: string;
  brandLabel: string;
  brandAliases: readonly string[];
  applianceType: ApplianceType;
  applianceLabel: string;
  title: string;
  summary: string;
  errorCode?: string;
  errorCodeAliases: readonly string[];
  symptomKeywords: readonly string[];
  sources: readonly TriageSource[];
  checkedSourceCount: number;
  sourceCount: number;
}

export interface TriageCodeRecord {
  id: string;
  href: string;
  brand: string;
  brandLabel: string;
  appliance: CatalogAppliance;
  code: string;
  aliases: readonly string[];
  title: string;
  meaning: string;
  source: TriageCodeSource;
}

export interface TriageIndex {
  brands: readonly TriageBrand[];
  appliances: readonly TriageAppliance[];
  trees: readonly TriageTreeRecord[];
  codes: readonly TriageCodeRecord[];
}

export type EmergencyRisk = "water" | "fire" | "gas" | "electrical";

export interface TriageResult {
  query: string;
  detected: {
    brand?: { slug: string; name: string };
    appliance?: { slug: CatalogAppliance; label: string };
    errorCodes: string[];
  };
  risks: EmergencyRisk[];
  tree?: TriageTreeRecord;
  codes: Array<{ entry: TriageCodeRecord; match: "exact code" | "related symptom" }>;
  confidence: "high" | "moderate" | "none";
  abstained: boolean;
}

const APPLIANCE_PHRASES: Readonly<Record<CatalogAppliance, readonly string[]>> = {
  "washing-machine": ["washing machine", "washer", "wash machine", "laundry machine", "front loader", "top loader"],
  dishwasher: ["dishwasher", "dish washer"],
  refrigerator: ["refrigerator", "fridge", "freezer", "fridge freezer"],
  dryer: ["clothes dryer", "tumble dryer", "dryer"],
  "oven-range": ["oven", "range", "stove", "cooktop", "cooker"],
  microwave: ["microwave", "microwave oven"],
  "air-conditioner": ["air conditioner", "air conditioning", "mini split", "mini-split", "ac unit"],
  "small-appliances": ["small appliance", "coffee maker", "toaster", "blender", "kettle", "vacuum"],
};

const EMERGENCY_PATTERNS: ReadonlyArray<{ risk: EmergencyRisk; pattern: RegExp }> = [
  { risk: "fire", pattern: /\b(?:smoke|smoking|burning|burnt|flame|fire)\b/ },
  { risk: "gas", pattern: /\bgas\b/ },
  { risk: "electrical", pattern: /\b(?:sparks?|sparking|shock|shocked|electric shock|tripped breaker|breaker tripped|breaker trips?|breaker keeps tripping)\b/ },
  { risk: "water", pattern: /\b(?:flood(?:ing|ed)?|leak(?:ing)?|water on floor|water near (?:the )?(?:cord|outlet|electric)|water everywhere|water coming out)\b/ },
];

const NEGATED_HAZARD_PREFIX = /\b(?:no|not|never|without|dont|doesnt|isnt|arent|wasnt|werent)\b(?:\s+\w+){0,3}\s*$/;

const STOP_WORDS = new Set([
  "a", "about", "and", "are", "at", "be", "beeps", "by", "for", "from", "has", "have", "i", "in", "is", "it", "me", "my", "of", "on", "or", "our", "please", "showing", "the", "this", "to", "was", "with", "would",
]);

function hasPhrase(normalizedQuery: string, phrase: string): boolean {
  const normalizedPhrase = normalizeSearchPhrase(phrase);
  if (!normalizedPhrase) return false;
  return ` ${normalizedQuery} `.includes(` ${normalizedPhrase} `);
}

function detectBrand(query: string, index: TriageIndex): TriageBrand | undefined {
  const matches = index.brands.flatMap((brand) => [brand.name, ...brand.aliases]
    .map((alias) => ({ brand, alias: normalizeSearchPhrase(alias) }))
    .filter(({ alias }) => hasPhrase(query, alias)));
  matches.sort((a, b) => b.alias.length - a.alias.length);
  return matches[0]?.brand;
}

function detectAppliance(query: string, index: TriageIndex): TriageAppliance | undefined {
  const matches = index.appliances.flatMap((appliance) => [appliance.label, ...appliance.aliases, ...(APPLIANCE_PHRASES[appliance.slug] ?? [])]
    .map((phrase) => ({ appliance, phrase: normalizeSearchPhrase(phrase) }))
    .filter(({ phrase }) => hasPhrase(query, phrase)));
  matches.sort((a, b) => b.phrase.length - a.phrase.length);
  return matches[0]?.appliance;
}

/** Match normalized code tokens, allowing common display punctuation/spacing such as `F5 E2` and `i 20`. */
function mentionedCode(queryTokens: readonly string[], values: readonly string[]): boolean {
  const compactValues = new Set(values.flatMap((value) => splitErrorCodeValues(value)).map(normalizeErrorCode).filter(Boolean));
  for (let start = 0; start < queryTokens.length; start += 1) {
    let combined = "";
    for (let width = 1; width <= 3 && start + width <= queryTokens.length; width += 1) {
      combined += normalizeErrorCode(queryTokens[start + width - 1]);
      if (compactValues.has(combined)) return true;
    }
  }
  return false;
}

function recognizedCodes(queryTokens: readonly string[], records: readonly TriageCodeRecord[]): Set<string> {
  const recognized = new Set<string>();
  for (const record of records) {
    if (mentionedCode(queryTokens, [record.code, ...record.aliases])) {
      for (const value of [record.code, ...record.aliases]) {
        for (const part of splitErrorCodeValues(value)) {
          if (mentionedCode(queryTokens, [part])) recognized.add(normalizeErrorCode(part));
        }
      }
    }
  }
  return recognized;
}

function getMatchedSymptoms(query: string) {
  return SYMPTOM_SYNONYMS.filter((synonym) => synonym.phrases.some((phrase) => hasPhrase(query, phrase)));
}

function wordsForScoring(query: string, brand: TriageBrand | undefined, appliance: TriageAppliance | undefined, codes: Set<string>): string[] {
  const ignored = new Set(STOP_WORDS);
  if (brand) for (const word of normalizeSearchPhrase([brand.name, ...brand.aliases].join(" ")).split(" ")) ignored.add(word);
  if (appliance) {
    for (const word of normalizeSearchPhrase([appliance.label, ...appliance.aliases, ...(APPLIANCE_PHRASES[appliance.slug] ?? [])].join(" ")).split(" ")) ignored.add(word);
  }
  for (const code of codes) for (const char of code.split(/(?<=\D)(?=\d)|(?<=\d)(?=\D)/)) ignored.add(char);
  return normalizeSearchPhrase(query).split(/\s+/).filter((word) => word.length > 1 && !ignored.has(word));
}

function treeMatchesCode(tree: TriageTreeRecord, queryTokens: readonly string[]): boolean {
  const values = [tree.errorCode ?? "", ...tree.errorCodeAliases];
  return values.some((value) => mentionedCode(queryTokens, [value]));
}

function scoreTree(
  tree: TriageTreeRecord,
  queryTokens: readonly string[],
  scoredWords: readonly string[],
  brand: TriageBrand | undefined,
  appliance: TriageAppliance | undefined,
  matchedSymptoms: ReturnType<typeof getMatchedSymptoms>,
): { score: number; exactCode: boolean; matchingWords: number } | undefined {
  const isBrandMatch = tree.brand === brand?.slug || tree.brandAliases.includes(brand?.slug ?? "");
  const isApplianceMatch = appliance && APPLIANCE_TO_TREE[appliance.slug] === tree.applianceType;
  if (brand && !isBrandMatch) return undefined;
  if (appliance && !isApplianceMatch) return undefined;

  const exactCode = treeMatchesCode(tree, queryTokens);
  const searchText = normalizeSearchPhrase([tree.title, tree.summary, ...tree.symptomKeywords].join(" "));
  const matchingWords = scoredWords.filter((word) => searchText.includes(word)).length;
  const treeCodes = [tree.errorCode ?? "", ...tree.errorCodeAliases].flatMap((value) => splitErrorCodeValues(value)).map(normalizeErrorCode);
  const matchesSynonym = matchedSymptoms.some((synonym) => synonym.codes.some((code) => treeCodes.includes(normalizeErrorCode(code)))
    || synonym.keywords.some((keyword) => searchText.includes(normalizeSearchPhrase(keyword))));
  const score = (exactCode ? 100 : 0) + (matchesSynonym ? 24 : 0) + matchingWords * 8 + (isBrandMatch ? 16 : 0) + (isApplianceMatch ? 12 : 0);
  return { score, exactCode, matchingWords };
}

const APPLIANCE_TO_TREE: Readonly<Record<CatalogAppliance, ApplianceType>> = {
  "washing-machine": "washer",
  dishwasher: "dishwasher",
  refrigerator: "refrigerator",
  dryer: "dryer",
  "oven-range": "oven",
  microwave: "microwave",
  "air-conditioner": "air_conditioner",
  "small-appliances": "small_appliance",
};

function sortCodes(
  codes: readonly TriageCodeRecord[],
  brand: TriageBrand | undefined,
  appliance: TriageAppliance | undefined,
): TriageCodeRecord[] {
  return [...codes].filter((entry) => (!brand || entry.brand === brand.slug) && (!appliance || entry.appliance === appliance.slug))
    .sort((a, b) => a.brandLabel.localeCompare(b.brandLabel) || a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: "base" }));
}

export function detectEmergencyRisks(query: string): EmergencyRisk[] {
  const normalized = normalizeSearchPhrase(query);
  return EMERGENCY_PATTERNS.filter(({ pattern }) => {
    const match = pattern.exec(normalized);
    if (!match) return false;
    const prefix = normalized.slice(Math.max(0, match.index - 48), match.index);
    return !NEGATED_HAZARD_PREFIX.test(prefix);
  }).map(({ risk }) => risk);
}

/**
 * Deterministic matching over the supplied, source-backed index. This function
 * never generates repair steps or infers a diagnosis; uncertain descriptions
 * deliberately return no tree and signal honest abstention.
 */
export function analyzeTriageQuery(query: string, index: TriageIndex): TriageResult {
  const originalQuery = query.trim();
  const normalizedQuery = normalizeSearchPhrase(originalQuery);
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const brand = detectBrand(normalizedQuery, index);
  const appliance = detectAppliance(normalizedQuery, index);
  const exactCodeRecords = index.codes.filter((entry) => mentionedCode(tokens, [entry.code, ...entry.aliases]));
  const explicitCodeResults = sortCodes(exactCodeRecords, brand, appliance);
  const exactCodeKeys = recognizedCodes(tokens, exactCodeRecords);
  const matchedSymptoms = getMatchedSymptoms(normalizedQuery);
  const scoredWords = wordsForScoring(originalQuery, brand, appliance, exactCodeKeys);
  const scoredTrees = index.trees.map((tree) => ({ tree, result: scoreTree(tree, tokens, scoredWords, brand, appliance, matchedSymptoms) }))
    .filter((candidate): candidate is { tree: TriageTreeRecord; result: NonNullable<ReturnType<typeof scoreTree>> } => candidate.result !== undefined)
    .sort((a, b) => b.result.score - a.result.score || a.tree.title.localeCompare(b.tree.title));

  const exactCodeTrees = scoredTrees.filter(({ result }) => result.exactCode);
  const uniqueExactCodeTree = exactCodeTrees.length === 1 && explicitCodeResults.length === 1 ? exactCodeTrees[0] : undefined;
  const firstTree = uniqueExactCodeTree ?? scoredTrees[0];
  const qualifiesByCode = Boolean(uniqueExactCodeTree);
  const qualifiesBySymptom = exactCodeTrees.length === 0 && Boolean(firstTree && firstTree.result.matchingWords >= 2
    && (matchedSymptoms.length > 0 || Boolean(brand && appliance)));
  const tree = qualifiesByCode ? uniqueExactCodeTree?.tree : qualifiesBySymptom ? firstTree?.tree : undefined;

  const relatedCodeKeys = new Set(matchedSymptoms.flatMap((symptom) => symptom.codes.map(normalizeErrorCode)));
  const relatedCodes = explicitCodeResults.length === 0 && relatedCodeKeys.size > 0
    ? sortCodes(index.codes.filter((entry) => [entry.code, ...entry.aliases].some((code) => relatedCodeKeys.has(normalizeErrorCode(code)))), brand, appliance)
    : [];
  const codeResults = (explicitCodeResults.length ? explicitCodeResults : relatedCodes).slice(0, 4).map((entry) => ({
    entry,
    match: explicitCodeResults.length ? "exact code" as const : "related symptom" as const,
  }));
  const risks = detectEmergencyRisks(originalQuery);
  const confidence: TriageResult["confidence"] = qualifiesByCode && (brand || appliance)
    ? "high"
    : tree && qualifiesBySymptom && brand && appliance
      ? "high"
      : tree || codeResults.length > 0
        ? "moderate"
        : "none";
  const abstained = confidence === "none";

  return {
    query: originalQuery,
    detected: {
      ...(brand ? { brand: { slug: brand.slug, name: brand.name } } : {}),
      ...(appliance ? { appliance: { slug: appliance.slug, label: appliance.label } } : {}),
      errorCodes: [...exactCodeKeys],
    },
    risks,
    ...(tree ? { tree } : {}),
    codes: codeResults,
    confidence,
    abstained,
  };
}
