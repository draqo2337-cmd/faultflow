import type { ApplianceCategoryInfo, BrandInfo, CatalogAppliance, CatalogRegion } from "@/types/catalog";

export const CATEGORY_LABELS: Record<CatalogAppliance, string> = {
  "washing-machine": "Washing machine",
  dishwasher: "Dishwasher",
  refrigerator: "Refrigerator & freezer",
  dryer: "Clothes dryer",
  "oven-range": "Oven, stove & range",
  microwave: "Microwave",
  "air-conditioner": "Air conditioner & mini-split",
  "small-appliances": "Small appliance",
};

export const applianceCategories: readonly ApplianceCategoryInfo[] = [
  { slug: "washing-machine", label: CATEGORY_LABELS["washing-machine"], plural: "Washing machines" },
  { slug: "dishwasher", label: CATEGORY_LABELS.dishwasher, plural: "Dishwashers" },
  { slug: "refrigerator", label: CATEGORY_LABELS.refrigerator, plural: "Refrigerators & freezers" },
  { slug: "dryer", label: CATEGORY_LABELS.dryer, plural: "Clothes dryers" },
  { slug: "oven-range", label: CATEGORY_LABELS["oven-range"], plural: "Ovens, stoves & ranges" },
  { slug: "microwave", label: CATEGORY_LABELS.microwave, plural: "Microwaves" },
  { slug: "air-conditioner", label: CATEGORY_LABELS["air-conditioner"], plural: "Air conditioners & mini-splits" },
  { slug: "small-appliances", label: CATEGORY_LABELS["small-appliances"], plural: "Small appliances" },
];

/** Market groups reflect the geographic scope of cited support sources, not complete product availability. */
export const brands: readonly BrandInfo[] = [
  { slug: "whirlpool", name: "Whirlpool", region: "American", country: "United States", marketCoverage: "US" },
  { slug: "ge", name: "GE Appliances", region: "American", country: "United States", marketCoverage: "US" },
  { slug: "maytag", name: "Maytag", region: "American", country: "United States", marketCoverage: "US" },
  { slug: "frigidaire", name: "Frigidaire", region: "American", country: "United States", marketCoverage: "US" },
  { slug: "kitchenaid", name: "KitchenAid", region: "American", country: "United States", marketCoverage: "US" },
  { slug: "amana", name: "Amana", region: "American", country: "United States", marketCoverage: "US" },
  { slug: "speed-queen", name: "Speed Queen", region: "American", country: "United States", marketCoverage: "Global" },
  { slug: "haier", name: "Haier", region: "Chinese", country: "China", marketCoverage: "Global" },
  { slug: "midea", name: "Midea", region: "Chinese", country: "China", marketCoverage: "Global" },
  { slug: "hisense", name: "Hisense", region: "Chinese", country: "China", marketCoverage: "Global" },
  { slug: "tcl", name: "TCL", region: "Chinese", country: "China", marketCoverage: "Global" },
  { slug: "gree", name: "GREE", region: "Chinese", country: "China", marketCoverage: "US" },
  { slug: "galanz", name: "Galanz", region: "Chinese", country: "China", marketCoverage: "US" },
  { slug: "aux", name: "AUX", region: "Chinese", country: "China", marketCoverage: "US" },
  { slug: "samsung", name: "Samsung", region: "Korean", country: "South Korea", marketCoverage: "Global" },
  { slug: "lg", name: "LG", region: "Korean", country: "South Korea", marketCoverage: "Global" },
  { slug: "daewoo", name: "Daewoo", region: "Korean", country: "South Korea", marketCoverage: "Global" },
  { slug: "aeg", name: "AEG", region: "European", country: "Germany", marketCoverage: "UK & EU" },
  { slug: "beko", name: "Beko", region: "European", country: "Türkiye", marketCoverage: "UK & EU" },
  { slug: "bosch", name: "Bosch", region: "European", country: "Germany", marketCoverage: "US" },
  { slug: "electrolux", name: "Electrolux", region: "European", country: "Sweden", marketCoverage: "Global" },
  { slug: "grundig", name: "Grundig", region: "European", country: "Germany", marketCoverage: "UK & EU" },
  { slug: "hoover", name: "Hoover", region: "European", country: "United Kingdom", marketCoverage: "UK & EU" },
  { slug: "hotpoint", name: "Hotpoint", region: "European", country: "United Kingdom", marketCoverage: "UK & EU" },
  { slug: "indesit", name: "Indesit", region: "European", country: "Italy", marketCoverage: "UK & EU" },
  { slug: "miele", name: "Miele", region: "European", country: "Germany", marketCoverage: "Global" },
  { slug: "smeg", name: "Smeg", region: "European", country: "Italy", marketCoverage: "UK & EU" },
  { slug: "siemens", name: "Siemens", region: "European", country: "Germany", marketCoverage: "UK & EU" },
  { slug: "candy", name: "Candy", region: "European", country: "Italy", marketCoverage: "UK & EU" },
  { slug: "zanussi", name: "Zanussi", region: "European", country: "Italy", marketCoverage: "UK & EU" },
];

export const categoryBySlug = (slug: string): ApplianceCategoryInfo | undefined =>
  applianceCategories.find((category) => category.slug === slug);
export const brandBySlug = (slug: string): BrandInfo | undefined =>
  brands.find((brand) => brand.slug === slug);
export const regionByBrand = (slug: string): CatalogRegion | undefined => brandBySlug(slug)?.region;

export function diagnosticAppliance(category: CatalogAppliance): "washer" | "dishwasher" | "dryer" | "refrigerator" | "oven" | "microwave" | "air_conditioner" | "small_appliance" {
  const values: Record<CatalogAppliance, "washer" | "dishwasher" | "dryer" | "refrigerator" | "oven" | "microwave" | "air_conditioner" | "small_appliance"> = {
    "washing-machine": "washer",
    dishwasher: "dishwasher",
    refrigerator: "refrigerator",
    dryer: "dryer",
    "oven-range": "oven",
    microwave: "microwave",
    "air-conditioner": "air_conditioner",
    "small-appliances": "small_appliance",
  };
  return values[category];
}
