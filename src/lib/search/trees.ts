import type { ApplianceType, DiagnosticTree } from "@/types/diagnostic";

/**
 * Lightweight, dependency-free search over the diagnostic registry.
 *
 * The index is intentionally a flat, serializable summary so it can be handed
 * from Server Components to the client search dialog without shipping every
 * node of every tree to the browser. Matching is token-based (AND semantics)
 * and scored so an exact error code outranks a keyword or summary hit.
 */

export interface SearchableTree {
  kind?: "diagnostic" | "error-code";
  id: string;
  href: string;
  brand: string;
  brandLabel: string;
  applianceType: ApplianceType;
  applianceLabel: string;
  title: string;
  summary: string;
  errorCode?: string;
  symptomKeywords: string[];
  difficulty: DiagnosticTree["difficulty"];
  estimatedTimeMinutes: number;
  verificationStatus: DiagnosticTree["verificationStatus"];
}

export interface TreeFilter {
  query?: string;
  brand?: string;
  appliance?: string;
  difficulty?: string;
}

/** Lowercase, strip diacritics and punctuation, collapse whitespace. */
function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function includesToken(haystack: string, token: string): boolean {
  return normalize(haystack).includes(token);
}

function scoreToken(tree: SearchableTree, token: string): number {
  const errorCode = tree.errorCode ? normalize(tree.errorCode) : "";
  if (errorCode && errorCode === token) return 60;
  if (errorCode && errorCode.startsWith(token)) return 45;
  if (tree.symptomKeywords.some((keyword) => normalize(keyword) === token)) return 34;
  if (tree.symptomKeywords.some((keyword) => normalize(keyword).includes(token))) return 26;

  const title = normalize(tree.title);
  if (title.split(" ").includes(token)) return 30;
  if (title.includes(token)) return 22;

  if (normalize(tree.brandLabel) === token || normalize(tree.brand) === token) return 18;
  if (includesToken(tree.applianceLabel, token)) return 16;
  if (normalize(tree.summary).includes(token)) return 8;
  return 0;
}

/**
 * Rank trees against a free-text query. Every token must match somewhere, so
 * "bosch drain" finds the Bosch drainage tree instead of every tree with a
 * drain-related word. An empty query returns the registry unchanged.
 */
export function searchTrees(
  trees: readonly SearchableTree[],
  query: string,
): SearchableTree[] {
  const normalized = normalize(query);
  if (!normalized) return [...trees];

  const tokens = Array.from(new Set(normalized.split(" ").filter(Boolean)));
  const scored: { tree: SearchableTree; score: number }[] = [];

  for (const tree of trees) {
    let total = 0;
    let matchesEveryToken = true;
    for (const token of tokens) {
      const score = scoreToken(tree, token);
      if (score === 0) {
        matchesEveryToken = false;
        break;
      }
      total += score;
    }
    if (!matchesEveryToken) continue;

    if (tree.errorCode && normalize(tree.errorCode) === normalized) total += 60;
    if (normalize(tree.title).includes(normalized)) total += 12;
    scored.push({ tree, score: total });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.tree.title.localeCompare(b.tree.title))
    .map((entry) => entry.tree);
}

/** Apply the query plus the brand/appliance/difficulty facets used by /diagnose. */
export function filterTrees(
  trees: readonly SearchableTree[],
  { query = "", brand = "all", appliance = "all", difficulty = "all" }: TreeFilter,
): SearchableTree[] {
  const matched = searchTrees(trees, query);
  return matched.filter(
    (tree) =>
      (brand === "all" || tree.brand === brand) &&
      (appliance === "all" || tree.applianceType === appliance) &&
      (difficulty === "all" || tree.difficulty === difficulty),
  );
}

/** Distinct facet values in first-seen order, for building filter chips. */
export function listFacets(trees: readonly SearchableTree[]) {
  const brands = new Map<string, string>();
  const appliances = new Map<string, string>();
  for (const tree of trees) {
    brands.set(tree.brand, tree.brandLabel);
    appliances.set(tree.applianceType, tree.applianceLabel);
  }
  return {
    brands: [...brands].map(([value, label]) => ({ value, label })),
    appliances: [...appliances].map(([value, label]) => ({ value, label })),
  };
}

export function toSearchableTree(
  tree: DiagnosticTree,
  brandLabel: string,
  applianceLabel: string,
): SearchableTree {
  return {
    kind: "diagnostic",
    id: tree.id,
    href: `/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`,
    brand: tree.brand,
    brandLabel,
    applianceType: tree.applianceType,
    applianceLabel,
    title: tree.title,
    summary: tree.summary,
    errorCode: tree.errorCode,
    symptomKeywords: tree.symptomKeywords,
    difficulty: tree.difficulty,
    estimatedTimeMinutes: tree.estimatedTimeMinutes,
    verificationStatus: tree.verificationStatus,
  };
}
