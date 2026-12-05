import { describe, expect, it } from "vitest";
import { decodeModelNumber, normalizeModelNumber } from "@/lib/model-number-decoder";
import { findRatingPlateGuide, ratingPlateGuides } from "@/data/model-finder-guides";

describe("model-number prefix decoder", () => {
  it.each([
    ["WGG244A0GB", "bosch", "UK/EU"],
    ["WF45R6100AW", "samsung", "US"],
    ["WM4000HWA", "lg", "US"],
    ["WTW5000DW", "whirlpool", "US"],
    ["WCA030", "miele", "UK/EU"],
    ["L7FEE845R", "aeg", "UK/EU"],
  ])("returns a cautious likely match for %s", (model, brand, marketHint) => {
    const guess = decodeModelNumber(model);
    expect(guess).toMatchObject({
      brand,
      appliance: "washing-machine",
      marketHint,
      confidence: "likely",
    });
    expect(guess?.marketHintNote).toMatch(/not|verify|regional/i);
  });

  it("normalizes copied separators before applying prefix rules", () => {
    expect(normalizeModelNumber(" wgg 244a0-gb ")).toBe("WGG244A0GB");
    expect(decodeModelNumber("wgg 244a0-gb")?.brand).toBe("bosch");
  });

  it("does not invent a brand or market for unsupported prefixes", () => {
    expect(decodeModelNumber("QZ-9000")).toBeUndefined();
    expect(decodeModelNumber("WF45R-OTHER")).toMatchObject({ brand: "samsung", marketHint: "Unknown" });
    expect(decodeModelNumber("WGG244A0")).toMatchObject({ brand: "bosch", marketHint: "Unknown" });
  });
});

describe("rating-plate manufacturer guide data", () => {
  it("uses direct official manufacturer pages and explicit source scopes", () => {
    expect(ratingPlateGuides.map((guide) => guide.brand)).toEqual([
      "bosch", "samsung", "lg", "whirlpool", "miele", "aeg",
    ]);
    for (const guide of ratingPlateGuides) {
      expect(guide.sourceUrl).toMatch(/^https:\/\//);
      expect(guide.locations.length).toBeGreaterThan(0);
      expect(guide.scopeNote).toMatch(/guidance|manual|family-level|category-level|general|does not confirm|not specific/i);
    }
  });

  it("keeps unsupported brand/appliance combinations explicitly unsupported", () => {
    expect(findRatingPlateGuide("smeg", "dishwasher")).toBeUndefined();
    expect(findRatingPlateGuide("bosch", "washing-machine")?.locations).toHaveLength(3);
    expect(findRatingPlateGuide("whirlpool", "washing-machine")?.locations).toHaveLength(1);
  });
});
