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
  it("has at least 400 canonical sourced entries across eight categories and 30 listed brands", () => {
    expect(errorCodes.length).toBeGreaterThanOrEqual(400);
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

  it("consolidates source-identical groups while preserving every alternate code and former route", () => {
    const groups = [
      { brand: "samsung", appliance: "washing-machine", canonical: "4c2", aliases: ["4E2", "CE", "14C2", "nF1"], legacy: "4e2" },
      { brand: "samsung", appliance: "washing-machine", canonical: "5e", aliases: ["5C", "nd", "SE", "SC", "1 5C"], legacy: "1-5c" },
      { brand: "samsung", appliance: "washing-machine", canonical: "e2", aliases: ["bE2", "6E2"], legacy: "be2" },
      { brand: "samsung", appliance: "washing-machine", canonical: "9c1", aliases: ["9C2", "PF", "2E", "9E1", "9E2", "UC", "19C1", "19C2"], legacy: "9c2--washing-machine" },
      { brand: "samsung", appliance: "washing-machine", canonical: "de", aliases: ["dS", "d5", "FL", "LO", "L0", "dE1", "dE2", "dC1", "dL", "1 dC"], legacy: "ds" },
      { brand: "samsung", appliance: "washing-machine", canonical: "1e", aliases: ["LE", "1C", "LC", "LC1", "1 1C", "1 LC"], legacy: "le" },
      { brand: "electrolux", appliance: "washing-machine", canonical: "e10", aliases: ["E11", "C1"], legacy: "e11" },
      { brand: "electrolux", appliance: "washing-machine", canonical: "e20", aliases: ["E21", "E22", "E23", "E24", "C2"], legacy: "c2" },
      { brand: "electrolux", appliance: "washing-machine", canonical: "e40", aliases: ["E41"], legacy: "e41" },
      { brand: "samsung", appliance: "dryer", canonical: "nc", aliases: ["NC1"], legacy: "nc1" },
      { brand: "samsung", appliance: "dryer", canonical: "tc5", aliases: ["tE5"], legacy: "te5" },
      { brand: "ge", appliance: "oven-range", canonical: "f0", aliases: ["F1", "F6", "F7"], legacy: "f1" },
      { brand: "ge", appliance: "oven-range", canonical: "f3", aliases: ["F4"], legacy: "f4" },
      { brand: "ge", appliance: "oven-range", canonical: "f5", aliases: ["F8"], legacy: "f8" },
      { brand: "ge", appliance: "oven-range", canonical: "f9", aliases: ["FC"], legacy: "fc" },
      { brand: "galanz", appliance: "microwave", canonical: "er38", aliases: ["Er39", "Er40"], legacy: "er39" },
      { brand: "galanz", appliance: "microwave", canonical: "er60", aliases: ["Er61"], legacy: "er61" },
    ] as const;
    for (const group of groups) {
      const entry = errorCodes.find((candidate) => candidate.brand === group.brand
        && candidate.appliance === group.appliance
        && candidate.code.replace(/[^A-Za-z0-9]/g, "").toLowerCase() === group.canonical
      );
      expect(entry, `${group.brand}/${group.canonical}`).toBeDefined();
      expect(entry?.aliases).toEqual(expect.arrayContaining([...group.aliases]));
      expect(findErrorCode(group.brand, group.legacy)?.id).toBe(entry?.id);
      for (const alias of group.aliases) {
        expect(filterErrorCodes({ brand: group.brand, appliance: group.appliance, query: alias }).map((match) => match.id), `${group.brand}/${group.appliance}/${alias}`).toContain(entry?.id);
      }
    }
    expect(groups).toHaveLength(17);
  });

  it("assigns each exact normalized code token to only one entry within its brand and appliance", () => {
    const owners = new Map<string, string>();
    for (const entry of errorCodes) {
      for (const code of [entry.code, ...(entry.aliases ?? [])]) {
        const token = code.replace(/[^A-Za-z0-9]/g, "");
        const key = `${entry.brand}/${entry.appliance}/${token}`;
        const owner = owners.get(key);
        expect(owner === undefined || owner === entry.id, `${key} belongs to both ${owner} and ${entry.id}`).toBe(true);
        owners.set(key, entry.id);
      }
    }
  });

  it("keeps reviewed similar-but-distinct code families as separate entries", () => {
    const exact = (brand: string, appliance: string, code: string) =>
      errorCodes.find((entry) => entry.brand === brand && entry.appliance === appliance && entry.code === code);
    const exceptions = [
      exact("lg", "washing-machine", "UE"), exact("lg", "washing-machine", "uE"),
      exact("lg", "washing-machine", "dE1"), exact("lg", "washing-machine", "dE2"),
      exact("samsung", "dryer", "9C1"), exact("samsung", "dryer", "9C2"),
      exact("lg", "air-conditioner", "CH01"), exact("lg", "air-conditioner", "CH21"),
      exact("galanz", "small-appliances", "E1"), exact("galanz", "small-appliances", "E2"),
      exact("galanz", "small-appliances", "E3"),
    ];
    expect(exceptions.every(Boolean)).toBe(true);
    expect(new Set(exceptions.map((entry) => entry?.id)).size).toBe(exceptions.length);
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

  it("registers and validates all 30 interactive trees", () => {
    expect(diagnosticTrees).toHaveLength(30);
    expect(validateAllTrees(diagnosticTrees).every((result) => result.ok)).toBe(true);
  });

  it("links catalog entries only to trees that exist in the published registry", () => {
    const treeKeys = new Set(diagnosticTrees.flatMap((tree) => [tree.id, tree.slug]));
    for (const entry of errorCodes) {
      if (entry.linkedTreeSlug) expect(treeKeys.has(entry.linkedTreeSlug), entry.id).toBe(true);
    }
  });
});
