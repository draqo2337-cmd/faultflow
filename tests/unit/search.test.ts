import { describe, expect, it } from "vitest";
import { globalSearchIndex, searchIndex } from "@/data/search-index";
import { brands } from "@/data/catalog";
import { boschWasherE18 } from "@/data/trees/bosch-washer-e18";
import { filterErrorCodes } from "@/data/error-codes";
import {
  filterTrees,
  listFacets,
  searchTrees,
  toSearchableTree,
} from "@/lib/search/trees";

const ids = (trees: ReturnType<typeof searchTrees>) => trees.map((tree) => tree.id);

describe("searchTrees", () => {
  it("returns every published tree for an empty query", () => {
    expect(searchTrees(searchIndex, "")).toHaveLength(searchIndex.length);
    expect(searchTrees(searchIndex, "   ")).toHaveLength(searchIndex.length);
  });

  it("ranks an exact error code first", () => {
    const results = searchTrees(searchIndex, "E18");
    expect(results[0]?.id).toBe("bosch-washer-e18");
  });

  it("matches symptom phrasing across multiple trees", () => {
    const results = ids(searchTrees(searchIndex, "not draining"));
    expect(results).toContain("bosch-washer-e18");
    expect(results).toContain("whirlpool-dishwasher-not-draining");
    expect(results).not.toContain("lg-washer-ue");
  });

  it("requires every query token to match somewhere", () => {
    expect(searchTrees(searchIndex, "bosch whirlpool")).toHaveLength(0);
  });

  it("is case-insensitive and finds brands and appliances", () => {
    expect(ids(searchTrees(searchIndex, "BOSCH"))).toEqual([
      "bosch-siemens-dishwasher-e24-e25-drainage",
      "bosch-dishwasher-e15-basepan-water",
      "bosch-washer-e18",
      "bosch-siemens-heat-pump-dryer-filter-container",
    ]);
    expect(ids(searchTrees(searchIndex, "lg"))).toEqual([
      "lg-refrigerator-er-if-ice-maker-fan",
      "lg-washer-ue",
      "lg-dryer-flow-sense-restriction",
      "panasonic-lg-samsung-microwave-no-heat-h97-h98",
    ]);
    expect(ids(searchTrees(searchIndex, "dishwasher"))).toHaveLength(7);
  });

  it.each([
    ["4 c", "4C"],
    ["uE", "UE"],
    ["er if", "ER IF"],
    ["f 11", "F11"],
  ])("matches separated/case-varied code query %s", (query, expectedCode) => {
    const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
    expect(searchTrees(globalSearchIndex, query).some((item) =>
      "errorCode" in item && [item.errorCode ?? "", ...(item.errorCodeAliases ?? [])]
        .flatMap((code) => code.split(/[\/;,|]+/))
        .some((code) => compact(code) === compact(expectedCode)),
    )).toBe(true);
    expect(searchTrees(searchIndex, query).some((item) =>
      "errorCode" in item && [item.errorCode ?? "", ...(item.errorCodeAliases ?? [])]
        .flatMap((code) => code.split(/[\/;,|]+/))
        .some((code) => compact(code) === compact(expectedCode)),
    )).toBe(true);
    expect(filterErrorCodes({ query }).some((entry) =>
      [entry.code, ...(entry.aliases ?? [])].some((code) => compact(code) === compact(expectedCode)),
    )).toBe(true);
  });

  it.each([
    ["water sitting in bottom", "f11"],
    ["not spinning", "ue"],
    ["freezer cold fridge warm", "22e"],
    ["clothes still wet", "d80"],
    ["leaking on floor", "e15"],
  ])("maps homeowner phrase %s to a sourced code or tree", (query, expectedCode) => {
    const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
    const results = searchTrees(globalSearchIndex, query);
    expect(results.some((item) => "errorCode" in item
      && [item.errorCode ?? "", ...(item.errorCodeAliases ?? [])]
        .flatMap((code) => code.split(/[\/;,|]+/))
        .some((code) => compact(code) === compact(expectedCode)),
    )).toBe(true);
  });

  it("returns no results for an unknown symptom", () => {
    expect(searchTrees(searchIndex, "microwave sparking")).toHaveLength(0);
  });
});

describe("global tool search index", () => {
  it("indexes the tools hub, Model Finder, and existing tools", () => {
    const toolRoutes = globalSearchIndex
      .filter((item) => item.kind === "tool")
      .map((item) => item.href);
    expect(toolRoutes).toEqual([
      "/tools",
      "/emergency",
      "/tools/triage-helper",
      "/tools/blink-counter",
      "/tools/model-finder",
      "/tools/warranty-rights",
      "/tools/quote-check",
      "/my-appliances",
      "/tools/energy-waste",
      "/fix-or-replace",
    ]);
    expect(searchTrees(globalSearchIndex, "blink counter").map((item) => item.href)).toContain(
      "/tools/blink-counter",
    );
    expect(searchTrees(globalSearchIndex, "energy waste").map((item) => item.href)).toContain(
      "/tools/energy-waste",
    );
    expect(searchTrees(globalSearchIndex, "where is my model number").map((item) => item.href)).toContain(
      "/tools/model-finder",
    );
  });

  it("indexes every brand hub and ranks the exact brand landing page for a brand query", () => {
    const brandResults = globalSearchIndex.filter((item) => item.kind === "brand");
    expect(brandResults).toHaveLength(brands.length);
    expect(brandResults.map((item) => item.href)).toEqual(
      brands.map((brand) => `/diagnose/${brand.slug}`),
    );
    expect(searchTrees(globalSearchIndex, "Midea")[0]).toMatchObject({
      kind: "brand",
      href: "/diagnose/midea",
    });
  });
});

describe("filterTrees", () => {
  it("applies brand, appliance, and difficulty facets together", () => {
    expect(filterTrees(searchIndex, { brand: "lg" }).map((tree) => tree.id)).toEqual([
      "lg-washer-ue",
      "lg-refrigerator-er-if-ice-maker-fan",
      "lg-dryer-flow-sense-restriction",
    ]);
    expect(filterTrees(searchIndex, { difficulty: "moderate" })).toHaveLength(13);
    expect(filterTrees(searchIndex, { appliance: "dishwasher" })).toHaveLength(7);
    expect(
      filterTrees(searchIndex, { brand: "lg", difficulty: "moderate" }),
    ).toHaveLength(0);
  });

  it("combines free-text search with facets", () => {
    expect(filterTrees(searchIndex, { query: "draining", brand: "bosch" })).toHaveLength(2);
    expect(filterTrees(searchIndex, { query: "draining", brand: "lg" })).toHaveLength(0);
  });
});

describe("listFacets", () => {
  it("returns distinct brands and appliances in registry order", () => {
    const facets = listFacets(searchIndex);
    expect(facets.brands.map((brand) => brand.value)).toEqual([
      "bosch", "lg", "whirlpool", "samsung", "maytag", "haier", "midea", "hisense", "ge", "gree",
      "miele", "beko", "electrolux", "hotpoint", "panasonic",
    ]);
    expect(facets.brands[1]?.label).toBe("LG");
    expect(facets.appliances.map((appliance) => appliance.value)).toEqual([
      "washer",
      "dishwasher",
      "refrigerator",
      "dryer",
      "air_conditioner",
      "oven",
      "microwave",
    ]);
  });
});

describe("toSearchableTree", () => {
  it("builds a serializable summary with a canonical href", () => {
    const summary = toSearchableTree(boschWasherE18, "Bosch", "Washing Machine");
    expect(summary.href).toBe("/diagnose/bosch/washer/e18-not-draining");
    expect(summary.errorCode).toBe("E18");
    expect(summary.brandLabel).toBe("Bosch");
    expect(summary).not.toHaveProperty("nodes");
    expect(JSON.parse(JSON.stringify(summary))).toEqual(summary);
  });
});
