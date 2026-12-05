import { describe, expect, it } from "vitest";
import { CATEGORY_LABELS, applianceCategories, brandBySlug, brands } from "@/data/catalog";
import { brandCounts, errorCodes, filterErrorCodes, findErrorCode, getEntryPath } from "@/data/error-codes";
import { diagnosticTrees } from "@/data/trees";
import { validateAllTrees } from "@/lib/diagnostics/validator";
import type { CatalogAppliance, CatalogRegion, ErrorSeverity } from "@/types/catalog";

const allowedAppliances = new Set<string>(applianceCategories.map((item) => item.slug));
const allowedRegions = new Set<string>(["American", "Chinese", "Korean", "European"] satisfies CatalogRegion[]);
const allowedSeverities = new Set<string>(["diy", "caution", "pro_only"] satisfies ErrorSeverity[]);

describe("v0.6.0 catalog integrity", () => {
  it("has at least 440 sourced entries across eight categories and 30 listed brands", () => {
    expect(errorCodes.length).toBeGreaterThanOrEqual(440);
    expect(applianceCategories).toHaveLength(8);
    expect(brands).toHaveLength(30);
    expect(new Set(errorCodes.map((entry) => entry.appliance)).size).toBe(8);
  });

  it("adds six UK/EU brands with official-source-backed hubs and category coverage", () => {
    const expected: Record<string, string[]> = {
      aeg: ["aeg.co.uk", "aeg.de"],
      zanussi: ["zanussi.co.uk"],
      hotpoint: ["hotpoint.co.uk"],
      hoover: ["hoover.co.uk"],
      smeg: ["smeguk.com"],
      grundig: ["grundig.co.uk", "grundig.com"],
    };

    for (const [slug, domains] of Object.entries(expected)) {
      const brand = brandBySlug(slug);
      const entries = errorCodes.filter((entry) => entry.brand === slug);
      expect(brand?.marketCoverage, slug).toBe("UK & EU");
      expect(entries.length, `${slug} has sourced code entries`).toBeGreaterThan(0);
      expect(new Set(entries.map((entry) => entry.appliance)).size, `${slug} has appliance-category coverage`).toBeGreaterThan(0);
      expect(entries.every((entry) => {
        const hostname = new URL(entry.source.url).hostname;
        return domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
      }), `${slug} sources use the verified manufacturer domains`).toBe(true);
    }
  });

  it("uses unique entry IDs and brand-scoped code-page slugs", () => {
    expect(new Set(errorCodes.map((entry) => entry.id)).size).toBe(errorCodes.length);
    expect(new Set(errorCodes.map((entry) => `${entry.brand}/${entry.slug}`)).size).toBe(errorCodes.length);
    for (const entry of errorCodes) {
      expect(entry.slug, entry.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      if (entry.aliases) {
        expect(entry.aliases.length, entry.id).toBeGreaterThan(0);
        expect(new Set(entry.aliases).size, entry.id).toBe(entry.aliases.length);
        expect(entry.aliases.every((alias) => alias.trim().length > 0), entry.id).toBe(true);
      }
      if (entry.legacySlugs) expect(entry.legacySlugs, entry.id).not.toContain(entry.slug);
    }
  });

  it("validates enums, manufacturer source URLs, causes, checks, and mandatory safety notes", () => {
    for (const entry of errorCodes) {
      expect(brandBySlug(entry.brand), `${entry.id} has a listed brand`).toBeDefined();
      expect(allowedAppliances.has(entry.appliance as CatalogAppliance), entry.id).toBe(true);
      expect(allowedRegions.has(entry.region), entry.id).toBe(true);
      expect(allowedSeverities.has(entry.severity), entry.id).toBe(true);
      expect(entry.source.url, entry.id).toMatch(/^https:\/\//);
      expect(entry.modelScopeConfidence, entry.id).toBe(entry.modelSeriesVerified ? "model_series_cited" : "brand_wide_general");
      expect(entry.source.title.trim(), entry.id).not.toBe("");
      expect(entry.likelyCauses.length, entry.id).toBeGreaterThan(0);
      expect(entry.safeQuickChecks.length, entry.id).toBeGreaterThan(0);
      expect(entry.safetyNote.trim(), entry.id).not.toBe("");
      if (entry.modelSeriesVerified) expect(entry.models.length, entry.id).toBeGreaterThan(0);
      if (entry.models.length === 0) expect(entry.modelSeriesVerified, entry.id).toBe(false);
    }
  });

  it("provides every brand hub and a stable dedicated page path for each code entry", () => {
    expect(brands.map((brand) => `/diagnose/${brand.slug}`)).toContain("/diagnose/samsung");
    for (const entry of errorCodes) {
      expect(getEntryPath(entry)).toBe(`/error-codes/${entry.brand}/${entry.slug}`);
    }
    expect(getEntryPath(errorCodes[0]!)).toMatch(/^\/error-codes\/[a-z0-9-]+\/[a-z0-9-]+$/);
  });

  it("resolves source-supported alternate codes and historical URLs to one canonical entry", () => {
    const samsung = findErrorCode("samsung", "4e");
    expect(samsung?.id).toBe("samsung-washing-machine-4c");
    expect(samsung?.aliases).toEqual(expect.arrayContaining(["1 4C", "nF", "4E"]));
    expect(findErrorCode("samsung", "1-4c")?.id).toBe(samsung?.id);
    expect(findErrorCode("samsung", "5c--washing-machine")?.id).toBe("samsung-washing-machine-5e");
    expect(findErrorCode("lg", "ue--washing-machine--48")?.slug).toBe("ue-lowercase");
  });

  it("assigns each canonical and legacy route to exactly one brand-scoped entry", () => {
    const paths = errorCodes.flatMap((entry) => [entry.slug, ...(entry.legacySlugs ?? [])]
      .map((slug) => `${entry.brand}/${slug}`));
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("uses one canonical label map and market groups separate from country of origin", () => {
    for (const category of applianceCategories) expect(category.label).toBe(CATEGORY_LABELS[category.slug]);
    expect(new Set(brands.map((brand) => brand.marketCoverage))).toEqual(new Set(["US", "UK & EU", "Global"]));
    expect(brands).toHaveLength(30);
  });

  it("canonicalizes manufacturer-grouped Smeg codes without duplicate code pages", () => {
    const smegWasherEntries = errorCodes.filter((entry) => entry.brand === "smeg" && entry.appliance === "washing-machine");
    const groupedWaterFlow = findErrorCode("smeg", "e05");
    const groupedLoad = findErrorCode("smeg", "e17");

    expect(smegWasherEntries).toHaveLength(2);
    expect(groupedWaterFlow?.aliases).toEqual(["E06", "E12"]);
    expect(groupedLoad?.aliases).toEqual(["E18"]);
    expect(filterErrorCodes({ query: "E06" }).some((entry) => entry.id === groupedWaterFlow?.id)).toBe(true);
    expect(filterErrorCodes({ query: "E18" }).some((entry) => entry.id === groupedLoad?.id)).toBe(true);
  });

  it("aggregates actual code coverage by brand without fabricating directory counts", () => {
    const counts = brandCounts();
    expect(counts.samsung?.codes).toBeGreaterThan(0);
    for (const brand of brands) {
      expect(counts[brand.slug]?.codes).toBe(errorCodes.filter((entry) => entry.brand === brand.slug).length);
    }
  });

  it("searches by aliases, exact model scope, brand, symptom, and category within a bounded index", () => {
    expect(filterErrorCodes({ query: "4E" }).some((entry) => entry.brand === "samsung")).toBe(true);
    const aliasEntry = errorCodes.find((entry) => entry.aliases?.length);
    expect(aliasEntry).toBeDefined();
    expect(filterErrorCodes({ query: aliasEntry!.aliases![0] }).some((entry) => entry.id === aliasEntry!.id)).toBe(true);
    expect(filterErrorCodes({ query: "MLH52S7AGS" }).some((entry) => entry.brand === "midea")).toBe(true);
    expect(filterErrorCodes({ query: "door lock", brand: "maytag" }).length).toBeGreaterThan(0);
    expect(filterErrorCodes({ appliance: "air-conditioner" }).length).toBeGreaterThan(0);
    const started = performance.now();
    for (let i = 0; i < 50; i += 1) filterErrorCodes({ query: "washer drain", region: "Korean" });
    expect(performance.now() - started).toBeLessThan(1500);
  });

  it("registers and validates all 23 interactive trees", () => {
    expect(diagnosticTrees).toHaveLength(23);
    expect(validateAllTrees(diagnosticTrees).every((result) => result.ok)).toBe(true);
  });

  it("links catalog entries only to trees that exist in the published registry", () => {
    const treeKeys = new Set(diagnosticTrees.flatMap((tree) => [tree.id, tree.slug]));
    for (const entry of errorCodes) {
      if (entry.linkedTreeSlug) expect(treeKeys.has(entry.linkedTreeSlug), entry.id).toBe(true);
    }
  });
});
