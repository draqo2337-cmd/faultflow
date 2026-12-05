import type { ApplianceType, DiagnosticTree } from "@/types/diagnostic";
import { boschWasherE18 } from "./bosch-washer-e18";
import { lgWasherUe } from "./lg-washer-ue";
import { whirlpoolDishwasherNotDraining } from "./whirlpool-dishwasher-not-draining";
import { expandedDiagnosticTrees } from "./expanded";

/**
 * Canonical tree registry — the single source of truth for all published
 * diagnostic trees. The graph validator runs over this list at build/test
 * time (npm run validate:trees).
 */

export const diagnosticTrees: readonly DiagnosticTree[] = [
  boschWasherE18,
  lgWasherUe,
  whirlpoolDishwasherNotDraining,
  ...expandedDiagnosticTrees,
];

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

const registry = new Map<string, DiagnosticTree>(
  diagnosticTrees.map((tree) => [
    registryKey(tree.brand, tree.applianceType, tree.slug),
    tree,
  ]),
);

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
    (tree) => tree.brand.toLowerCase() === b && tree.applianceType.toLowerCase() === a,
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
    const key = `${tree.brand}|${tree.applianceType}`;
    if (!seen.has(key)) {
      seen.add(key);
      combos.push({ brand: tree.brand, appliance: tree.applianceType });
    }
  }
  return combos;
}
