import { APPLIANCE_DISPLAY, BRAND_DISPLAY, diagnosticTrees } from "@/data/trees";
import { toSearchableTree, type SearchableTree } from "@/lib/search/trees";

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
