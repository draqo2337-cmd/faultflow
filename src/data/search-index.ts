import { APPLIANCE_DISPLAY, BRAND_DISPLAY, diagnosticTrees } from "@/data/trees";
import { toSearchableTree, type SearchableTree } from "@/lib/search/trees";
import { errorCodes, getEntryPath } from "@/data/error-codes";
import { brandBySlug, categoryBySlug, diagnosticAppliance } from "@/data/catalog";

/**
 * Flat, serializable search index for navigation, search, and filtering.
 * Server Components pass this to client components so the browser never
 * receives the full diagnostic node graphs.
 */
export const searchIndex: readonly SearchableTree[] = diagnosticTrees.map((tree) =>
  toSearchableTree(
    tree,
    BRAND_DISPLAY[tree.brand] ?? tree.brand,
    APPLIANCE_DISPLAY[tree.applianceType] ?? tree.applianceType,
  ),
);

/** Search palette entries remain flat: no diagnostic graphs or full catalog records are sent to the browser. */
export const globalSearchIndex: readonly SearchableTree[] = [
  ...searchIndex,
  ...errorCodes.map((entry): SearchableTree => ({
    kind: "error-code",
    id: entry.id,
    href: getEntryPath(entry),
    brand: entry.brand,
    brandLabel: brandBySlug(entry.brand)?.name ?? entry.brand,
    applianceType: diagnosticAppliance(entry.appliance),
    applianceLabel: categoryBySlug(entry.appliance)?.label ?? entry.appliance,
    title: `${entry.code}${entry.aliases?.length ? ` (also ${entry.aliases.join(", ")})` : ""} — ${entry.title}`,
    summary: `${entry.plainEnglishMeaning} ${entry.aliases?.join(" ") ?? ""} ${entry.models.join(" ")} ${entry.modelScopeNote}`,
    errorCode: entry.code,
    symptomKeywords: [...entry.likelyCauses, ...entry.safeQuickChecks],
    difficulty: "easy",
    estimatedTimeMinutes: 0,
    verificationStatus: "needs_review",
  })),
];
