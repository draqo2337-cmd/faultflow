import { brandBySlug } from "@/data/catalog";
import { normalizeSearchPhrase } from "@/lib/search/synonyms";
import type { ErrorCodeEntry, ErrorSeverity, ModelScopeConfidence } from "@/types/catalog";

/** Minimal result-card and pre-normalized search data sent to the catalog client. */
export interface ErrorCodeBrowserEntry {
  id: string;
  slug: string;
  code: string;
  aliases: readonly string[];
  brand: string;
  brandLabel: string;
  region: string;
  appliance: string;
  title: string;
  plainEnglishMeaning: string;
  severity: ErrorSeverity;
  modelScopeConfidence: ModelScopeConfidence;
  hasLinkedTree: boolean;
  sourceUrl: string;
  searchText: string;
}

/**
 * Strip record-only provenance and long-form details from the client payload,
 * while preserving every term and field used by the existing directory search.
 */
export function makeErrorCodeBrowserEntries(
  entries: readonly ErrorCodeEntry[],
): readonly ErrorCodeBrowserEntry[] {
  return entries.map((entry) => {
    const brandLabel = brandBySlug(entry.brand)?.name ?? entry.brand;
    const aliases = entry.aliases ?? [];
    const codeLabels = [entry.code, ...aliases];
    return {
      id: entry.id,
      slug: entry.slug,
      code: entry.code,
      aliases,
      brand: entry.brand,
      brandLabel,
      region: entry.region,
      appliance: entry.appliance,
      title: entry.title,
      plainEnglishMeaning: entry.plainEnglishMeaning,
      severity: entry.severity,
      modelScopeConfidence: entry.modelScopeConfidence,
      hasLinkedTree: Boolean(entry.linkedTreeSlug),
      sourceUrl: entry.source.url,
      searchText: normalizeSearchPhrase([
        ...codeLabels,
        entry.title,
        entry.plainEnglishMeaning,
        brandLabel,
        entry.brand,
        entry.region,
        entry.appliance,
        ...entry.models,
        ...entry.likelyCauses,
        ...entry.safeQuickChecks,
        entry.modelScopeNote,
      ].join(" ")),
    };
  });
}
