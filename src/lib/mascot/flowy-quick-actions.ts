import { triageIndex } from "@/lib/search/triage-index";
import { normalizeErrorCode, splitErrorCodeValues } from "@/lib/search/synonyms";
import type { MessageKey } from "@/lib/i18n/messages/en";
import type { TriageCodeRecord, TriageIndex, TriageTreeRecord } from "@/lib/search/triage-assistant";
import type { ApplianceType } from "@/types/diagnostic";
import type { CatalogAppliance } from "@/types/catalog";

export type FlowyQuickAction =
  | { kind: "link"; id: string; labelKey: Extract<MessageKey, `flowy.quickAction.${string}`>; href: string }
  | { kind: "copy-technician-brief"; id: "copy-technician-brief"; labelKey: Extract<MessageKey, `flowy.quickAction.${string}`> };

const TREE_TO_CATALOG_APPLIANCE: Readonly<Partial<Record<ApplianceType, CatalogAppliance>>> = {
  washer: "washing-machine",
  dishwasher: "dishwasher",
  refrigerator: "refrigerator",
  dryer: "dryer",
  oven: "oven-range",
  microwave: "microwave",
  air_conditioner: "air-conditioner",
  small_appliance: "small-appliances",
};

const CATALOG_TO_TREE_APPLIANCE: Readonly<Record<CatalogAppliance, ApplianceType>> = {
  "washing-machine": "washer",
  dishwasher: "dishwasher",
  refrigerator: "refrigerator",
  dryer: "dryer",
  "oven-range": "oven",
  microwave: "microwave",
  "air-conditioner": "air_conditioner",
  "small-appliances": "small_appliance",
};

function withQuery(path: string, values: Readonly<Record<string, string | undefined>>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

function codeTokens(record: TriageCodeRecord): Set<string> {
  return new Set([record.code, ...record.aliases]
    .flatMap(splitErrorCodeValues)
    .map(normalizeErrorCode)
    .filter(Boolean));
}

function treeForCode(record: TriageCodeRecord, index: TriageIndex): TriageTreeRecord | undefined {
  const tokens = codeTokens(record);
  const applianceType = CATALOG_TO_TREE_APPLIANCE[record.appliance];
  return index.trees.find((tree) => {
    if (tree.applianceType !== applianceType || (tree.brand !== record.brand && !tree.brandAliases.includes(record.brand))) return false;
    return [tree.errorCode ?? "", ...tree.errorCodeAliases]
      .flatMap(splitErrorCodeValues)
      .map(normalizeErrorCode)
      .some((token) => token && tokens.has(token));
  });
}

function forErrorCode(record: TriageCodeRecord, index: TriageIndex): FlowyQuickAction[] {
  const quoteHref = withQuery("/tools/quote-check", {
    appliance: record.appliance,
    brand: record.brandLabel,
    code: record.code,
  });
  const actions: FlowyQuickAction[] = [
    { kind: "link", id: "quote-code", labelKey: "flowy.quickAction.quoteForCode", href: quoteHref },
    {
      kind: "link",
      id: "fix-or-replace",
      labelKey: "flowy.quickAction.fixOrReplace",
      href: withQuery("/fix-or-replace", { brand: record.brandLabel, code: record.code }),
    },
  ];
  const linkedTree = treeForCode(record, index);
  if (linkedTree) actions.push({ kind: "link", id: "guided-check", labelKey: "flowy.quickAction.guidedCheck", href: linkedTree.href });
  return actions;
}

function forDiagnostic(tree: TriageTreeRecord): FlowyQuickAction[] {
  const appliance = TREE_TO_CATALOG_APPLIANCE[tree.applianceType];
  return [
    {
      kind: "link",
      id: "fair-repair-cost",
      labelKey: "flowy.quickAction.fairRepairCost",
      href: withQuery("/tools/quote-check", { appliance, brand: tree.brandLabel, code: tree.errorCode }),
    },
    { kind: "copy-technician-brief", id: "copy-technician-brief", labelKey: "flowy.quickAction.copyTechnicianBrief" },
    { kind: "link", id: "model-finder", labelKey: "flowy.quickAction.modelFinder", href: "/tools/model-finder" },
  ];
}

export function getFlowyQuickActions(pathname: string, index: TriageIndex = triageIndex): FlowyQuickAction[] {
  if (pathname === "/") {
    return [
      { kind: "link", id: "blink-counter", labelKey: "flowy.quickAction.countBlinkingLeds", href: "/tools/blink-counter" },
      { kind: "link", id: "quote-check", labelKey: "flowy.quickAction.repairQuote", href: "/tools/quote-check" },
      { kind: "link", id: "model-finder", labelKey: "flowy.quickAction.modelNumber", href: "/tools/model-finder" },
    ];
  }

  if (pathname.startsWith("/error-codes/")) {
    const code = index.codes.find((record) => record.href === pathname);
    if (code) return forErrorCode(code, index);
  }

  if (pathname.startsWith("/diagnose/")) {
    const tree = index.trees.find((record) => record.href === pathname);
    if (tree) return forDiagnostic(tree);
  }

  return [
    { kind: "link", id: "find-problem", labelKey: "flowy.quickAction.findProblem", href: "/diagnose" },
    { kind: "link", id: "appliance-passport", labelKey: "flowy.quickAction.appliancesQr", href: "/my-appliances" },
    { kind: "link", id: "emergency-guide", labelKey: "flowy.quickAction.emergency", href: "/emergency" },
  ];
}
