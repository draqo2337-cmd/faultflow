import type { ApplianceCategoryInfo, BrandInfo, CatalogAppliance, CatalogRegion } from "@/types/catalog";

export const applianceCategories: readonly ApplianceCategoryInfo[] = [
  { slug: "washing-machine", label: "Washing machine", plural: "Washing machines" },
  { slug: "dishwasher", label: "Dishwasher", plural: "Dishwashers" },
  { slug: "refrigerator", label: "Refrigerator & freezer", plural: "Refrigerators & freezers" },
  { slug: "dryer", label: "Clothes dryer", plural: "Clothes dryers" },
  { slug: "oven-range", label: "Oven, stove & range", plural: "Ovens, stoves & ranges" },
  { slug: "microwave", label: "Microwave", plural: "Microwaves" },
  { slug: "air-conditioner", label: "Air conditioner & mini-split", plural: "Air conditioners & mini-splits" },
  { slug: "small-appliances", label: "Small appliance", plural: "Small appliances" },
];

/** Brand directory follows the v0.3.0 regional scope; catalog counts are computed from verified entries. */
export const brands: readonly BrandInfo[] = [
  { slug: "whirlpool", name: "Whirlpool", region: "American", country: "United States" },
  { slug: "ge", name: "GE Appliances", region: "American", country: "United States" },
  { slug: "maytag", name: "Maytag", region: "American", country: "United States" },
  { slug: "frigidaire", name: "Frigidaire", region: "American", country: "United States" },
  { slug: "kitchenaid", name: "KitchenAid", region: "American", country: "United States" },
  { slug: "amana", name: "Amana", region: "American", country: "United States" },
  { slug: "speed-queen", name: "Speed Queen", region: "American", country: "United States" },
  { slug: "haier", name: "Haier", region: "Chinese", country: "China" },
  { slug: "midea", name: "Midea", region: "Chinese", country: "China" },
  { slug: "hisense", name: "Hisense", region: "Chinese", country: "China" },
  { slug: "tcl", name: "TCL", region: "Chinese", country: "China" },
  { slug: "gree", name: "GREE", region: "Chinese", country: "China" },
  { slug: "galanz", name: "Galanz", region: "Chinese", country: "China" },
  { slug: "aux", name: "AUX", region: "Chinese", country: "China" },
  { slug: "samsung", name: "Samsung", region: "Korean", country: "South Korea" },
  { slug: "lg", name: "LG", region: "Korean", country: "South Korea" },
  { slug: "daewoo", name: "Daewoo", region: "Korean", country: "South Korea" },
  { slug: "bosch", name: "Bosch", region: "European", country: "Germany" },
  { slug: "beko", name: "Beko", region: "European", country: "Türkiye" },
  { slug: "electrolux", name: "Electrolux", region: "European", country: "Sweden" },
  { slug: "miele", name: "Miele", region: "European", country: "Germany" },
  { slug: "siemens", name: "Siemens", region: "European", country: "Germany" },
  { slug: "indesit", name: "Indesit", region: "European", country: "Italy" },
  { slug: "candy", name: "Candy", region: "European", country: "Italy" },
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
