import { describe, expect, it } from "vitest";
import { globalSearchIndex, searchIndex } from "@/data/search-index";
import { boschWasherE18 } from "@/data/trees/bosch-washer-e18";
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
      "bosch-dishwasher-e15-basepan-water",
      "bosch-washer-e18",
    ]);
    expect(ids(searchTrees(searchIndex, "lg"))).toEqual([
      "lg-refrigerator-er-if-ice-maker-fan",
      "lg-washer-ue",
    ]);
    expect(ids(searchTrees(searchIndex, "dishwasher"))).toEqual([
      "whirlpool-dishwasher-not-draining",
      "bosch-dishwasher-e15-basepan-water",
      "ge-dishwasher-not-starting-dead-control",
    ]);
  });

  it("returns no results for an unknown symptom", () => {
    expect(searchTrees(searchIndex, "microwave sparking")).toHaveLength(0);
  });
});

describe("global tool search index", () => {
  it("indexes the tools hub, five utilities, estimator deep link, and calculator", () => {
    const toolRoutes = globalSearchIndex
      .filter((item) => item.kind === "tool")
      .map((item) => item.href);
    expect(toolRoutes).toEqual([
      "/tools",
      "/tools/blink-counter",
      "/tools/warranty-rights",
      "/tools/quote-check",
      "/my-appliances",
      "/fix-or-replace#energy-waste",
      "/fix-or-replace",
    ]);
    expect(searchTrees(globalSearchIndex, "blink counter").map((item) => item.href)).toContain(
      "/tools/blink-counter",
    );
    expect(searchTrees(globalSearchIndex, "energy waste").map((item) => item.href)).toContain(
      "/fix-or-replace#energy-waste",
    );
  });
});

describe("filterTrees", () => {
  it("applies brand, appliance, and difficulty facets together", () => {
    expect(filterTrees(searchIndex, { brand: "lg" }).map((tree) => tree.id)).toEqual([
      "lg-washer-ue",
      "lg-refrigerator-er-if-ice-maker-fan",
    ]);
    expect(filterTrees(searchIndex, { difficulty: "moderate" })).toHaveLength(13);
    expect(filterTrees(searchIndex, { appliance: "dishwasher" })).toHaveLength(3);
    expect(
      filterTrees(searchIndex, { brand: "lg", difficulty: "moderate" }),
    ).toHaveLength(1);
  });

  it("combines free-text search with facets", () => {
    expect(filterTrees(searchIndex, { query: "draining", brand: "bosch" })).toHaveLength(1);
    expect(filterTrees(searchIndex, { query: "draining", brand: "lg" })).toHaveLength(0);
  });
});

describe("listFacets", () => {
  it("returns distinct brands and appliances in registry order", () => {
    const facets = listFacets(searchIndex);
    expect(facets.brands.map((brand) => brand.value)).toEqual([
      "bosch", "lg", "whirlpool", "samsung", "maytag", "haier", "midea", "hisense", "ge", "gree",
    ]);
    expect(facets.brands[1]?.label).toBe("LG");
    expect(facets.appliances.map((appliance) => appliance.value)).toEqual([
      "washer",
      "dishwasher",
      "refrigerator",
      "dryer",
      "air_conditioner",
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
