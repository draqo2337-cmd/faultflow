import { describe, expect, it } from "vitest";
import {
  calculateEnergyWaste,
  ELECTRICITY_RATE_PRESETS,
  ENERGY_WASTE_PROFILES,
} from "@/lib/tools/energy-waste";

describe("calculateEnergyWaste", () => {
  it("uses the dirty-AC-filter midpoint and calculates annual, five-year and monthly costs", () => {
    const estimate = calculateEnergyWaste("air-conditioner", "dirty-ac-filter-coils", 2000, 0.26);

    expect(estimate.extraKwhPerYear).toBe(200);
    expect(estimate.annualCost).toBe(52);
    expect(estimate.fiveYearCost).toBe(260);
    expect(estimate.monthlySavings).toBe(4.33);
    expect(estimate.condition.basis).toMatch(/5–15%/);
  });

  it("uses the selected appliance profile and its transparent condition factor", () => {
    const washer = calculateEnergyWaste("washer", "aging-washer", 500, 0.17);
    const dryer = calculateEnergyWaste("dryer", "aging-dryer", 1000, 0.12);

    expect(washer.extraKwhPerYear).toBe(100);
    expect(washer.annualCost).toBe(17);
    expect(dryer.extraKwhPerYear).toBe(200);
    expect(dryer.annualCost).toBe(24);
  });

  it("falls back to the profile condition when a stale condition ID is supplied", () => {
    const estimate = calculateEnergyWaste("refrigerator", "removed-condition", 600, 0.17);

    expect(estimate.condition.id).toBe("worn-gasket");
    expect(estimate.extraKwhPerYear).toBe(60);
  });

  it("keeps zero use or a zero tariff at zero cost", () => {
    expect(calculateEnergyWaste("washer", "aging-washer", 0, 0).annualCost).toBe(0);
    expect(calculateEnergyWaste("washer", "aging-washer", 1000, 0).fiveYearCost).toBe(0);
  });

  it("bounds invalid and extreme input values without producing non-finite results", () => {
    const negative = calculateEnergyWaste("refrigerator", "worn-gasket", -5, -1);
    const nonFinite = calculateEnergyWaste("refrigerator", "worn-gasket", Number.NaN, Number.POSITIVE_INFINITY);
    const capped = calculateEnergyWaste("air-conditioner", "dirty-ac-filter-coils", 100_000, 10);

    expect(negative.annualUseKwh).toBe(0);
    expect(negative.annualCost).toBe(0);
    expect(nonFinite.annualUseKwh).toBe(ENERGY_WASTE_PROFILES.refrigerator.defaultAnnualKwh);
    expect(nonFinite.electricityRate).toBe(0);
    expect(Number.isFinite(nonFinite.fiveYearCost)).toBe(true);
    expect(capped.annualUseKwh).toBe(50_000);
    expect(capped.electricityRate).toBe(5);
  });

  it("exposes the specified regional preset rates and currencies", () => {
    expect(ELECTRICITY_RATE_PRESETS.US).toMatchObject({ rate: 0.17, currency: "USD" });
    expect(ELECTRICITY_RATE_PRESETS.UK).toMatchObject({ rate: 0.26, currency: "GBP" });
    expect(ELECTRICITY_RATE_PRESETS.EU).toMatchObject({ rate: 0.3, currency: "EUR" });
    expect(ELECTRICITY_RATE_PRESETS.ASIA).toMatchObject({ rate: 0.12, currency: "USD" });
  });
});
