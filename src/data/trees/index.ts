import type { ApplianceType, DiagnosticDiagramId, DiagnosticNode, DiagnosticTree } from "@/types/diagnostic";
import { boschWasherE18 } from "./bosch-washer-e18";
import { lgWasherUe } from "./lg-washer-ue";
import { whirlpoolDishwasherNotDraining } from "./whirlpool-dishwasher-not-draining";
import { expandedDiagnosticTrees } from "./expanded";
import { phase2EuDiagnosticTrees } from "./phase2-eu";
import { phase3NonWasherDiagnosticTrees } from "./phase3-non-washer";

/**
 * Canonical tree registry — the single source of truth for all published
 * diagnostic trees. The graph validator runs over this list at build/test
 * time (`npm run validate:trees`).
 */

function questionOrder(tree: DiagnosticTree): string[] {
  const ordered: string[] = [];
  const queue = [tree.startNodeId];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id || visited.has(id)) continue;
    visited.add(id);
    const node = tree.nodes[id];
    if (!node) continue;
    if (node.type === "question") {
      ordered.push(id);
      queue.push(...node.options.map((option) => option.nextNodeId));
    } else if (node.type === "safety_gate") {
      queue.push(node.nextNodeId);
    }
  }
  return ordered;
}

function specializedDiagram(tree: DiagnosticTree, node: Extract<DiagnosticNode, { type: "question" }>): DiagnosticDiagramId | undefined {
  const text = `${node.title} ${node.prompt}`.toLowerCase();
  const instructions = node.howToCheck?.join(" ").toLowerCase() ?? "";
  const listenOnly = /\b(?:listen(?:ing)?|hear)\b/.test(text);
  if (tree.applianceType === "washer") {
    if (/inlet|fill hose|water supply|supply issue|supply taps|mesh screen/.test(text)
      || /(?:check|inspect|clean).{0,100}\b(?:inlet|fill hose|supply taps?|mesh screen)\b/.test(instructions)) {
      return "water-inlet-screen";
    }
    if (!listenOnly && /filter|coin trap|impeller|pump access|drain pump/.test(text)) return "washer-drain-filter";
  }
  if (tree.applianceType === "dishwasher" && !listenOnly && /filter|sump|pump cover|impeller/.test(text)) {
    return "dishwasher-sump-filter";
  }
  if (tree.applianceType === "dryer" && /lint|vent|duct|airflow|flow sense|exhaust/.test(text)) {
    return "dryer-airflow-vent";
  }
  if (tree.applianceType === "refrigerator" && /coil|vent|gasket|airflow|door seal/.test(text)) {
    return "fridge-coils-airflow";
  }
  if (tree.applianceType === "oven" && /breaker|temperature probe|oven sensor|power reset/.test(text)) {
    return "oven-breaker-sensor";
  }
  if (tree.applianceType === "air_conditioner" && /filter|clearance|outdoor unit|condenser|airflow/.test(text)) {
    return "ac-filter-clearance";
  }
  return undefined;
}

function addStepDiagrams(tree: DiagnosticTree): DiagnosticTree {
  const nodes: Record<string, DiagnosticNode> = { ...tree.nodes };
  const orderedQuestions = questionOrder(tree);
  const modelQuestionId = orderedQuestions.find((id) => {
    const node = nodes[id];
    const text = node?.type === "question"
      ? `${node.title} ${node.prompt} ${(node.howToCheck ?? []).join(" ")}`
      : "";
    return node?.type === "question" && /\bmodel number\b|\bmodel family\b|model label|rating (?:plate|label)|serial number|e[-– ]?nr|nameplate|read (?:the )?(?:complete|full|exact) model|manual.{0,80}(?:exact|full) (?:washer )?model|(?:exact|full) (?:washer )?model.{0,80}manual/i.test(text);
  });
  if (modelQuestionId) {
    const ratingQuestion = nodes[modelQuestionId];
    if (ratingQuestion?.type === "question" && !ratingQuestion.diagramId) {
      nodes[modelQuestionId] = { ...ratingQuestion, diagramId: "rating-plate-locations" };
    }
  }

  for (const id of orderedQuestions) {
    const node = nodes[id];
    if (node?.type !== "question" || node.diagramId) continue;
    const diagramId = specializedDiagram(tree, node);
    if (diagramId) nodes[id] = { ...node, diagramId };
  }

  return { ...tree, nodes };
}

export const diagnosticTrees: readonly DiagnosticTree[] = [
  boschWasherE18,
  lgWasherUe,
  whirlpoolDishwasherNotDraining,
  ...expandedDiagnosticTrees,
  ...phase2EuDiagnosticTrees,
  ...phase3NonWasherDiagnosticTrees,
].map(addStepDiagrams);

export const BRAND_DISPLAY: Record<string, string> = {
  bosch: "Bosch",
  lg: "LG",
  whirlpool: "Whirlpool",
  samsung: "Samsung",
  maytag: "Maytag",
  haier: "Haier",
  midea: "Midea",
  hisense: "Hisense",
  ge: "GE Appliances",
  gree: "GREE",
  miele: "Miele",
  beko: "Beko",
  electrolux: "Electrolux",
  aeg: "AEG",
  hotpoint: "Hotpoint",
  indesit: "Indesit",
  siemens: "Siemens",
  zanussi: "Zanussi",
  panasonic: "Panasonic",
};

export const APPLIANCE_DISPLAY: Record<ApplianceType, string> = {
  washer: "Washing Machine",
  dishwasher: "Dishwasher",
  dryer: "Dryer",
  refrigerator: "Refrigerator",
  oven: "Oven",
  microwave: "Microwave",
  air_conditioner: "Air conditioner / mini-split",
  small_appliance: "Small appliance",
};

export function registryKey(brand: string, appliance: string, slug: string): string {
  return `${brand.toLowerCase()}/${appliance.toLowerCase()}/${slug.toLowerCase()}`;
}

const registry = new Map<string, DiagnosticTree>();
for (const tree of diagnosticTrees) {
  for (const brand of [tree.brand, ...(tree.brandAliases ?? [])]) {
    registry.set(registryKey(brand, tree.applianceType, tree.slug), tree);
  }
}

export function getTree(brand: string, appliance: string, slug: string): DiagnosticTree | undefined {
  return registry.get(registryKey(brand, appliance, slug));
}

export function getTreeById(treeId: string): DiagnosticTree | undefined {
  return diagnosticTrees.find((tree) => tree.id === treeId);
}

export function getTreesForBrandAppliance(
  brand: string,
  appliance: string,
): DiagnosticTree[] {
  const b = brand.toLowerCase();
  const a = appliance.toLowerCase();
  return diagnosticTrees.filter(
    (tree) =>
      (tree.brand.toLowerCase() === b || tree.brandAliases?.some((alias) => alias.toLowerCase() === b)) &&
      tree.applianceType.toLowerCase() === a,
  );
}

export interface BrandApplianceCombo {
  brand: string;
  appliance: ApplianceType;
}

export function listBrandApplianceCombos(): BrandApplianceCombo[] {
  const seen = new Set<string>();
  const combos: BrandApplianceCombo[] = [];
  for (const tree of diagnosticTrees) {
    for (const brand of [tree.brand, ...(tree.brandAliases ?? [])]) {
      const key = `${brand}|${tree.applianceType}`;
      if (!seen.has(key)) {
        seen.add(key);
        combos.push({ brand, appliance: tree.applianceType });
      }
    }
  }
  return combos;
}
