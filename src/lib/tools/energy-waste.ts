export type EnergyWasteApplianceId = "refrigerator" | "air-conditioner" | "washer" | "dryer";
export type EnergyWasteCurrency = "USD" | "GBP" | "EUR";
export type ElectricityRatePresetId = "US" | "UK" | "EU" | "ASIA";

export interface EnergyWasteCondition {
  id: string;
  label: string;
  /** Fraction of the entered annual appliance use used as a planning estimate. */
  wasteFraction: number;
  basis: string;
  sourceLabel: string;
  sourceUrl: string;
}

export interface EnergyWasteProfile {
  label: string;
  defaultAnnualKwh: number;
  conditions: EnergyWasteCondition[];
}

export const ENERGY_WASTE_PROFILES: Record<EnergyWasteApplianceId, EnergyWasteProfile> = {
  refrigerator: {
    label: "Refrigerator",
    defaultAnnualKwh: 600,
    conditions: [
      {
        id: "worn-gasket",
        label: "Worn or loose door gasket",
        wasteFraction: 0.1,
        basis:
          "The 10% factor is a FaultFlow planning assumption, not a measured or universal gasket penalty. DOE advises keeping refrigerator seals airtight but does not set one percentage for every model.",
        sourceLabel: "DOE Energy Saver Guide",
        sourceUrl: "https://www.energy.gov/sites/default/files/2022-08/energy-saver-guide-2022.pdf",
      },
    ],
  },
  "air-conditioner": {
    label: "Air conditioner",
    defaultAnnualKwh: 2000,
    conditions: [
      {
        id: "dirty-ac-filter-coils",
        label: "Dirty air filter or coils",
        wasteFraction: 0.1,
        basis:
          "DOE says routinely cleaning or replacing filters can lower AC energy use by 5–15%; this estimate uses the 10% midpoint for filter maintenance. The source does not quantify coil fouling, and this is not a measurement of your unit.",
        sourceLabel: "DOE Home Cooling 101",
        sourceUrl: "https://www.energy.gov/sites/prod/files/2014/06/f16/HomeCooling101.pdf",
      },
    ],
  },
  washer: {
    label: "Clothes washer",
    defaultAnnualKwh: 300,
    conditions: [
      {
        id: "aging-washer",
        label: "10+ year washer / older regular model",
        wasteFraction: 0.2,
        basis:
          "This is a comparison proxy, not an age-specific prediction: ENERGY STAR says certified washers use about 20% less energy than regular washers. Actual savings depend on the models and use.",
        sourceLabel: "ENERGY STAR clothes washers",
        sourceUrl: "https://www.energystar.gov/products/clothes_washers",
      },
    ],
  },
  dryer: {
    label: "Clothes dryer",
    defaultAnnualKwh: 1000,
    conditions: [
      {
        id: "aging-dryer",
        label: "10+ year electric dryer / older model",
        wasteFraction: 0.2,
        basis:
          "The 20% factor is a FaultFlow planning assumption, not an age-specific or model-specific ENERGY STAR figure. Dryer technology, cycle choices and load size can change use substantially.",
        sourceLabel: "ENERGY STAR clothes dryers",
        sourceUrl: "https://www.energystar.gov/products/clothes_dryers",
      },
    ],
  },
};

export const ELECTRICITY_RATE_PRESETS: Record<
  ElectricityRatePresetId,
  { label: string; rate: number; currency: EnergyWasteCurrency }
> = {
  US: { label: "United States", rate: 0.17, currency: "USD" },
  UK: { label: "United Kingdom", rate: 0.26, currency: "GBP" },
  EU: { label: "European Union reference", rate: 0.3, currency: "EUR" },
  ASIA: { label: "Asia reference (USD)", rate: 0.12, currency: "USD" },
};

export interface EnergyWasteEstimate {
  profile: EnergyWasteProfile;
  condition: EnergyWasteCondition;
  annualUseKwh: number;
  extraKwhPerYear: number;
  electricityRate: number;
  annualCost: number;
  fiveYearCost: number;
  monthlySavings: number;
}

function clampFinite(value: number, fallback: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateEnergyWaste(
  applianceId: EnergyWasteApplianceId,
  conditionId: string,
  annualUseKwh: number,
  electricityRate: number,
): EnergyWasteEstimate {
  const profile = ENERGY_WASTE_PROFILES[applianceId];
  const condition = profile.conditions.find((item) => item.id === conditionId) ?? profile.conditions[0];
  const safeAnnualUse = clampFinite(annualUseKwh, profile.defaultAnnualKwh, 0, 50_000);
  const safeRate = clampFinite(electricityRate, 0, 0, 5);
  const extraKwhPerYear = Math.round(safeAnnualUse * condition.wasteFraction * 10) / 10;
  const annualCost = roundMoney(extraKwhPerYear * safeRate);

  return {
    profile,
    condition,
    annualUseKwh: safeAnnualUse,
    extraKwhPerYear,
    electricityRate: safeRate,
    annualCost,
    fiveYearCost: roundMoney(annualCost * 5),
    monthlySavings: roundMoney(annualCost / 12),
  };
}
