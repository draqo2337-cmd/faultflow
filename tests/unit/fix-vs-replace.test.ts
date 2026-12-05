import { describe, expect, it } from "vitest";
import {
  calculateFixOrReplace,
  FIX_OR_REPLACE_DEFAULTS,
  type FixOrReplaceInput,
} from "@/lib/diagnostics/fix-vs-replace";

function input(overrides: Partial<FixOrReplaceInput> = {}): FixOrReplaceInput {
  return {
    repairCost: 200,
    replacementCost: 700,
    installationCost: 60,
    ageYears: 6,
    expectedLifeYears: 12,
    monthlyEnergySavings: 0,
    ...overrides,
  };
}

describe("calculateFixOrReplace", () => {
  it("recommends repair when the machine is young and the quote is modest", () => {
    const result = calculateFixOrReplace(FIX_OR_REPLACE_DEFAULTS);
    expect(result.verdict).toBe("repair");
    expect(result.savingsFromRepair).toBeGreaterThan(0);
    expect(result.remainingLifeYears).toBe(8);
    expect(result.horizonYears).toBe(5);
  });

  it("recommends replacement once the expected service life is used up", () => {
    const result = calculateFixOrReplace(input({ ageYears: 12 }));
    expect(result.verdict).toBe("replace");
    expect(result.remainingLifeYears).toBe(0);
    expect(result.horizonYears).toBe(0);
    expect(result.reasons[0]).toMatch(/expected service life/i);
  });

  it("recommends replacement when the quote equals the replacement price", () => {
    const result = calculateFixOrReplace(input({ repairCost: 700, monthlyEnergySavings: 0 }));
    expect(result.verdict).toBe("replace");
    expect(result.repairCostSharePercent).toBe(100);
  });

  it("recommends replacement for a large late-life repair", () => {
    const result = calculateFixOrReplace(input({ ageYears: 11, repairCost: 350 }));
    expect(result.verdict).toBe("replace");
    expect(result.reasons.some((reason) => /two years/i.test(reason))).toBe(true);
  });

  it("reports a close call when the routes are within about a fifth", () => {
    const result = calculateFixOrReplace(input({ repairCost: 300 }));
    expect(result.verdict).toBe("close_call");
    expect(result.reasons.some((reason) => /second quote/i.test(reason))).toBe(true);
  });

  it("credits energy savings to the replacement route", () => {
    const withoutSavings = calculateFixOrReplace(input({ monthlyEnergySavings: 0 }));
    const withSavings = calculateFixOrReplace(input({ monthlyEnergySavings: 10 }));
    expect(withSavings.energySavingsTotal).toBe(600);
    expect(withSavings.repairTotal - withoutSavings.repairTotal).toBe(600);
    expect(withSavings.replaceTotal).toBe(withoutSavings.replaceTotal);
    expect(withSavings.savingsFromRepair).toBeLessThan(withoutSavings.savingsFromRepair);
  });

  it("grows the annual maintenance budget with age", () => {
    const young = calculateFixOrReplace(input({ ageYears: 1 }));
    const old = calculateFixOrReplace(input({ ageYears: 10 }));
    expect(old.annualMaintenanceBudget).toBeGreaterThan(young.annualMaintenanceBudget);
  });

  it("sanitises negative and non-finite inputs", () => {
    const result = calculateFixOrReplace({
      repairCost: -50,
      replacementCost: Number.NaN,
      installationCost: -10,
      ageYears: -3,
      expectedLifeYears: 0,
      monthlyEnergySavings: -5,
    });
    expect(result.repairTotal).toBe(0);
    expect(result.replaceTotal).toBe(0);
    expect(result.repairCostSharePercent).toBe(0);
    expect(Number.isInteger(result.repairTotal)).toBe(true);
  });

  it("caps the planning horizon at five years", () => {
    const result = calculateFixOrReplace(input({ ageYears: 0, expectedLifeYears: 20 }));
    expect(result.horizonYears).toBe(5);
    expect(result.remainingLifeYears).toBe(20);
  });
});
