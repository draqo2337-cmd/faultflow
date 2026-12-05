import type { CatalogAppliance } from "@/types/catalog";

export const REPAIR_FAULTS = [
  { id: "drain-pump", label: "Drain pump" },
  { id: "water-inlet-valve", label: "Water inlet valve" },
  { id: "water-leak-hose", label: "Water leak / hose" },
  { id: "door-lock", label: "Door lock / latch" },
  { id: "drum-bearings", label: "Drum bearings" },
  { id: "door-seal-gasket", label: "Door seal / gasket" },
  { id: "heating-element", label: "Heating element" },
  { id: "control-board", label: "Control board" },
  { id: "sealed-system", label: "Sealed system / compressor" },
  { id: "sensor-thermistor", label: "Sensor / thermistor" },
] as const;

export type RepairFaultCategory = (typeof REPAIR_FAULTS)[number]["id"];
export type RepairCurrency = "USD" | "GBP" | "EUR";

export const REPAIR_QUESTIONS: Record<RepairFaultCategory, readonly string[]> = {
  "drain-pump": [
    "What tests ruled out a blocked filter, drain hose, or household drain before identifying the pump?",
    "Does the quote include the pump, fitting, diagnosis, call-out, and any return visit?",
    "Can you show me the failed part or explain the test result that confirmed it?",
  ],
  "door-lock": [
    "Was the latch or interlock tested, and were the strike, hinge alignment, and wiring checked too?",
    "Does the price include the complete lock assembly, fitting, diagnosis, and call-out?",
    "Is the replacement compatible with my exact model, and what parts and labor warranty applies?",
  ],
  "water-inlet-valve": [
    "What checks ruled out a closed tap, kinked hose, blocked inlet screen, or low household water pressure?",
    "What test confirms the inlet valve itself has failed rather than a control, wiring, or pressure-sensing issue?",
    "Does the written quote include the model-matched valve, fitting, diagnosis, call-out, and a parts-and-labor warranty?",
  ],
  "water-leak-hose": [
    "Where exactly is the leak, and what evidence identifies the hose or connection as its source?",
    "Will the repair include the correct hose, clamps or seals, installation, and a leak test under normal operation?",
    "Does the quote include diagnosis, call-out, labor, and any follow-up if the leak returns?",
  ],
  "heating-element": [
    "What test confirmed the element failed, and were the fuse, thermostat, and wiring checked?",
    "Does the quote include the element, labor, diagnosis, call-out, and any tax or VAT?",
    "Is this the correct element for my model, and is the repair covered by a parts and labor guarantee?",
  ],
  "control-board": [
    "What readings or tests point to the board rather than a sensor, connector, wiring, or another part?",
    "Is board repair or a tested replacement possible, and does the price include programming and diagnosis?",
    "Does the quote cover the part, labor, call-out, and a warranty if the same fault returns?",
  ],
  "sealed-system": [
    "What test confirmed a compressor or sealed-system fault rather than a relay, fan, sensor, or leak elsewhere?",
    "Does the written quote include leak testing, refrigerant handling, parts, labor, and any follow-up visit?",
    "Is the technician qualified for refrigerant work, and what warranty applies to the sealed-system repair?",
  ],
  "sensor-thermistor": [
    "What measured temperature or resistance result shows the sensor is outside its specification?",
    "Were the connector, wiring, thermostat, and control board checked before naming the sensor?",
    "Does the price include the sensor, fitting, diagnosis, calibration, call-out, and a parts warranty?",
  ],
  "drum-bearings": [
    "What inspection or test confirms bearing wear rather than an unbalanced load, loose item, or another noisy component?",
    "Does this model allow bearing replacement separately, or does the quote require a tub or drum assembly?",
    "Does the written price include parts, the labor-intensive repair, call-out, and a warranty on the work?",
  ],
  "door-seal-gasket": [
    "Was the seal checked for trapped debris, installation issues, and damage before recommending replacement?",
    "Is the proposed gasket the correct part for my exact model, and does the quote include fitting and a leak test?",
    "Are diagnosis, call-out, labor, and the new seal all included in the written total?",
  ],
};

export interface RepairBenchmark {
  appliance: CatalogAppliance;
  fault: RepairFaultCategory;
  currency: RepairCurrency;
  low: number;
  high: number;
  market: string;
  scopeNote: string;
  source: {
    publisher: string;
    label: string;
    url: string;
    published: string;
  };
  sampleSize?: number;
  confidence: "moderate" | "limited";
}

const BOZMANFIX_SOURCE = {
  publisher: "Bozmanfix",
  label: "Appliance Repair Cost by Part: 53 Components, Full Tickets",
  url: "https://bozmanfix.com/appliance-repair-parts-cost/",
  published: "October 2026; underlying component calculations dated August 2026",
} as const;

const US_SCOPE =
  "United States: Bozmanfix completed jobs in Florida, Georgia, Texas, North Carolina, Pennsylvania, and South Carolina. This is the middle half (25th–75th percentile) of the provider’s full tickets, including part, labor, and service call—not a nationwide average.";

const CHECKATRADE_WASHER_SOURCE = {
  publisher: "Checkatrade",
  label: "Washing machine repair costs in the UK",
  url: "https://www.checkatrade.com/blog/cost-guides/washing-machine-repair-cost/",
  published: "April 2026",
} as const;

const CHECKATRADE_DISHWASHER_SOURCE = {
  publisher: "Checkatrade",
  label: "Dishwasher repair cost UK: 2026 price guide",
  url: "https://www.checkatrade.com/blog/cost-guides/dishwasher-repair-cost/",
  published: "November 2026",
} as const;

const USD_BENCHMARKS: RepairBenchmark[] = [
  {
    appliance: "washing-machine",
    fault: "drain-pump",
    currency: "USD",
    low: 338,
    high: 441,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Washer drain-pump replacement; 214 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 214,
    confidence: "moderate",
  },
  {
    appliance: "washing-machine",
    fault: "door-lock",
    currency: "USD",
    low: 300,
    high: 423,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Washer door lock or lid-switch jobs are grouped by the source; 158 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 158,
    confidence: "moderate",
  },
  {
    appliance: "washing-machine",
    fault: "control-board",
    currency: "USD",
    low: 411,
    high: 577,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Washer motor-control-board replacement; 76 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 76,
    confidence: "moderate",
  },
  {
    appliance: "dishwasher",
    fault: "drain-pump",
    currency: "USD",
    low: 303,
    high: 419,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Dishwasher drain-pump replacement; 297 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 297,
    confidence: "moderate",
  },
  {
    appliance: "dishwasher",
    fault: "heating-element",
    currency: "USD",
    low: 302,
    high: 529,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Dishwasher heating-element replacement; 42 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 42,
    confidence: "moderate",
  },
  {
    appliance: "dishwasher",
    fault: "control-board",
    currency: "USD",
    low: 341,
    high: 448,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Dishwasher control-board replacement; 36 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 36,
    confidence: "moderate",
  },
  {
    appliance: "refrigerator",
    fault: "sensor-thermistor",
    currency: "USD",
    low: 327,
    high: 444,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Source groups refrigerator thermostats and temperature sensors; this is not a thermistor-only sample. 138 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 138,
    confidence: "limited",
  },
  {
    appliance: "refrigerator",
    fault: "control-board",
    currency: "USD",
    low: 429,
    high: 650,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Refrigerator control-board replacement; 78 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 78,
    confidence: "moderate",
  },
  {
    appliance: "refrigerator",
    fault: "sealed-system",
    currency: "USD",
    low: 482,
    high: 1237,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Refrigerator compressor replacements; 72 completed jobs. The source notes compressor and sealed-system jobs vary substantially in scope.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 72,
    confidence: "limited",
  },
  {
    appliance: "dryer",
    fault: "heating-element",
    currency: "USD",
    low: 315,
    high: 436,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Dryer heating-element replacement; 380 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 380,
    confidence: "moderate",
  },
  {
    appliance: "dryer",
    fault: "control-board",
    currency: "USD",
    low: 395,
    high: 640,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Dryer control-board replacement; 21 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 21,
    confidence: "limited",
  },
  {
    appliance: "oven-range",
    fault: "heating-element",
    currency: "USD",
    low: 292,
    high: 437,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Oven/range bake or broil element replacement; 30 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 30,
    confidence: "moderate",
  },
  {
    appliance: "oven-range",
    fault: "door-lock",
    currency: "USD",
    low: 286,
    high: 564,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Source groups oven/range door hinges, latches, and locks; this is not a latch-only sample. 26 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 26,
    confidence: "limited",
  },
  {
    appliance: "oven-range",
    fault: "control-board",
    currency: "USD",
    low: 400,
    high: 526,
    market: "United States (Bozmanfix service areas)",
    scopeNote: `${US_SCOPE} Oven/range control-board replacement; 62 completed jobs.`,
    source: BOZMANFIX_SOURCE,
    sampleSize: 62,
    confidence: "moderate",
  },
];

const GBP_BENCHMARKS: RepairBenchmark[] = [
  {
    appliance: "washing-machine",
    fault: "drain-pump",
    currency: "GBP",
    low: 130,
    high: 170,
    market: "United Kingdom (Checkatrade guide)",
    scopeNote:
      "Composed guide: Checkatrade lists £70–£110 for supply and fitting the pump, plus an average call-out of about £60. Extra diagnosis/labor may apply, the call-out varies by region, and VAT treatment is not stated by the source.",
    source: CHECKATRADE_WASHER_SOURCE,
    confidence: "limited",
  },
  {
    appliance: "dishwasher",
    fault: "drain-pump",
    currency: "GBP",
    low: 185,
    high: 310,
    market: "United Kingdom (Checkatrade guide)",
    scopeNote:
      "Composed guide: £120–£160 supply-and-fit pump cost plus the separately listed £65–£150 call-out fee. The call-out usually covers the first hour; additional labor may apply, and VAT treatment is not stated by the source.",
    source: CHECKATRADE_DISHWASHER_SOURCE,
    confidence: "limited",
  },
  {
    appliance: "dishwasher",
    fault: "heating-element",
    currency: "GBP",
    low: 265,
    high: 430,
    market: "United Kingdom (Checkatrade guide)",
    scopeNote:
      "Composed guide: £200–£280 supply-and-fit heating-element cost plus the separately listed £65–£150 call-out fee. The call-out usually covers the first hour; additional labor may apply, and VAT treatment is not stated by the source.",
    source: CHECKATRADE_DISHWASHER_SOURCE,
    confidence: "limited",
  },
  {
    appliance: "dishwasher",
    fault: "control-board",
    currency: "GBP",
    low: 315,
    high: 500,
    market: "United Kingdom (Checkatrade guide)",
    scopeNote:
      "Composed guide: £250–£350 supply-and-fit control-board cost plus the separately listed £65–£150 call-out fee. The call-out usually covers the first hour; additional labor may apply, and VAT treatment is not stated by the source.",
    source: CHECKATRADE_DISHWASHER_SOURCE,
    confidence: "limited",
  },
];

const EUR_BENCHMARKS: RepairBenchmark[] = [
  {
    appliance: "washing-machine",
    fault: "drain-pump",
    currency: "EUR",
    low: 200,
    high: 350,
    market: "Austria (MyHammer guide; EUR)",
    scopeNote:
      "Approximate Austria-specific total-cost guide for pump replacement. MyHammer describes its market estimates as AI-assisted. The page discusses the part, travel, and labor, but its illustrative arithmetic is not perfectly reconciled; actual costs vary by model and region. This is not a euro-area-wide average.",
    source: {
      publisher: "MyHammer Austria",
      label: "Was kostet es, eine Waschmaschine zu reparieren?",
      url: "https://www.my-hammer.at/elektrik/preis-radar/waschmaschine-reparieren",
      published: "21 August 2026",
    },
    confidence: "limited",
  },
];

export const repairBenchmarks: readonly RepairBenchmark[] = [
  ...USD_BENCHMARKS,
  ...GBP_BENCHMARKS,
  ...EUR_BENCHMARKS,
];

export const BENCHMARKED_APPLIANCE_FAULT_PAIRS = new Set(
  repairBenchmarks.map((benchmark) => `${benchmark.appliance}|${benchmark.fault}`),
);

export function findRepairBenchmark(
  appliance: CatalogAppliance,
  fault: RepairFaultCategory,
  currency: RepairCurrency,
): RepairBenchmark | undefined {
  return repairBenchmarks.find(
    (benchmark) =>
      benchmark.appliance === appliance &&
      benchmark.fault === fault &&
      benchmark.currency === currency,
  );
}

export function formatRepairMoney(value: number, currency: RepairCurrency): string {
  const locale = currency === "USD" ? "en-US" : currency === "GBP" ? "en-GB" : "en-IE";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}
