import { describe, expect, it } from "vitest";
import { analyzeTriageQuery, detectEmergencyRisks } from "@/lib/search/triage-assistant";
import { triageIndex } from "@/lib/search/triage-index";

describe("source-constrained deterministic triage", () => {
  it("matches the Samsung washer 5E sample to an existing tree and exact cited code entry", () => {
    const result = analyzeTriageQuery("my samsung washer has water sitting at the bottom and beeps 5E", triageIndex);

    expect(result.detected).toMatchObject({ brand: { slug: "samsung" }, appliance: { slug: "washing-machine" }, errorCodes: ["5e"] });
    expect(result.tree?.id).toBe("samsung-washer-5e-drain-error");
    expect(result.tree?.href).toMatch(/^\/diagnose\/samsung\/washer\//);
    expect(result.codes.map(({ entry }) => entry.id)).toContain("samsung-washing-machine-5e");
    expect(result.codes[0]?.entry.href).toBe("/error-codes/samsung/5e");
    expect(result.codes[0]?.entry.source.url).toBe("https://www.samsung.com/us/support/troubleshoot/TSG10000997/");
    expect(result.confidence).toBe("high");
    expect(result.abstained).toBe(false);
  });

  it("matches the Whirlpool warm-fridge/cold-freezer symptom without inventing an error code", () => {
    const result = analyzeTriageQuery("fridge warm freezer cold whirlpool", triageIndex);

    expect(result.detected.brand?.slug).toBe("whirlpool");
    expect(result.detected.appliance?.slug).toBe("refrigerator");
    expect(result.tree?.id).toBe("whirlpool-kitchenaid-fridge-warm-section");
    expect(result.codes).toHaveLength(0);
    expect(result.tree?.sources.length).toBeGreaterThan(0);
    expect(result.confidence).toBe("high");
  });

  it("matches Bosch E15 and returns the canonical guide, tree route, and registered source URL", () => {
    const result = analyzeTriageQuery("bosch dishwasher E15 water in base", triageIndex);

    expect(result.tree?.id).toBe("bosch-dishwasher-e15-basepan-water");
    expect(result.tree?.href).toMatch(/^\/diagnose\/bosch\/dishwasher\//);
    expect(result.codes).toHaveLength(1);
    expect(result.codes[0]?.entry.href).toBe("/error-codes/bosch/e15");
    expect(result.codes[0]?.entry.source).toMatchObject({
      title: "Bosch Dishwasher Error Codes",
      publisher: "Bosch Home Appliances (US official support)",
      url: "https://www.bosch-home.com/us/owner-support/dishwashers/error-codes",
    });
  });

  it.each([
    ["Bosch dishwasher e-15", "e15"],
    ["Electrolux dishwasher i 20", "i20"],
  ])("extracts the known code from punctuation/spacing in %s", (query, normalizedCode) => {
    const result = analyzeTriageQuery(query, triageIndex);
    expect(result.detected.errorCodes).toContain(normalizedCode);
    expect(result.codes.length).toBeGreaterThan(0);
    expect(result.codes.every(({ entry }) => entry.source.url.startsWith("https://"))).toBe(true);
  });

  it("recognizes a canonical code without exposing grouped aliases as a fake detected code", () => {
    const result = analyzeTriageQuery("Samsung washing machine reports 5E", triageIndex);
    expect(result.detected.errorCodes).toEqual(["5e"]);
  });

  it("does not select an arbitrary tree when an exact code is shared across brands or appliances", () => {
    const ambiguous = analyzeTriageQuery("E1", triageIndex);
    expect(ambiguous.detected.errorCodes).toContain("e1");
    expect(ambiguous.tree).toBeUndefined();
    expect(ambiguous.codes.length).toBeGreaterThan(0);

    const disambiguated = analyzeTriageQuery("Gree air conditioner E1", triageIndex);
    expect(disambiguated.tree?.id).toBe("gree-midea-mini-split-e1-e6");
  });

  it("elevates emergency terms even when a source-backed match also exists", () => {
    const result = analyzeTriageQuery("Bosch dishwasher E15 with water leaking near an outlet and smoke", triageIndex);
    expect(result.risks).toEqual(["fire", "water"]);
    expect(result.tree?.id).toBe("bosch-dishwasher-e15-basepan-water");
    expect(result.codes[0]?.entry.href).toBe("/error-codes/bosch/e15");
  });

  it("detects gas, breaker, and flood language and ignores explicitly negated hazards", () => {
    expect(detectEmergencyRisks("I smell gas near the oven")).toContain("gas");
    expect(detectEmergencyRisks("The breaker keeps tripping and there are sparks")).toContain("electrical");
    expect(detectEmergencyRisks("Water is flooding the laundry room")).toContain("water");
    expect(detectEmergencyRisks("The washer is not leaking and there is no smoke")).toEqual([]);
  });

  it("abstains honestly when no source-backed record supports an unusual description", () => {
    const result = analyzeTriageQuery("toaster vibrates in a strange pattern", triageIndex);
    expect(result.confidence).toBe("none");
    expect(result.abstained).toBe(true);
    expect(result.tree).toBeUndefined();
    expect(result.codes).toEqual([]);
  });

  it("returns only links copied from canonical registry records", () => {
    const result = analyzeTriageQuery("Bosch dishwasher E15", triageIndex);
    expect(result.tree).toEqual(expect.objectContaining({
      id: expect.stringMatching(/^bosch-dishwasher-e15/),
      href: "/diagnose/bosch/dishwasher/e15-basepan-water",
      sources: expect.arrayContaining([expect.objectContaining({ url: "https://www.bosch-home.com/us/owner-support/get-support/support-selfhelp-dishwasher-error-e15" })]),
    }));
    expect(result.codes[0]?.entry).toEqual(expect.objectContaining({
      id: "bosch-dishwasher-e15",
      href: "/error-codes/bosch/e15",
      source: expect.objectContaining({ url: "https://www.bosch-home.com/us/owner-support/dishwashers/error-codes" }),
    }));
  });
});
