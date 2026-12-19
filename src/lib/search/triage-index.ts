import { applianceCategories, brandBySlug, brands } from "@/data/catalog";
import { errorCodes, getEntryPath } from "@/data/error-codes";
import { searchIndex } from "@/data/search-index";
import { diagnosticTrees } from "@/data/trees";
import type { TriageIndex } from "@/lib/search/triage-assistant";

const BRAND_ALIASES: Readonly<Record<string, readonly string[]>> = {
  ge: ["GE", "General Electric", "GE Appliances"],
  whirlpool: ["Whirlpool Corporation"],
  lg: ["LG Electronics"],
  samsung: ["Samsung Electronics"],
  aeg: ["AEG", "Electrolux AEG"],
  electrolux: ["Electrolux Group"],
  bosch: ["BSH", "Bosch Home Appliances"],
};

const APPLIANCE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "washing-machine": ["washer", "washing machine", "wash machine", "laundry"],
  dishwasher: ["dish washer"],
  refrigerator: ["fridge", "freezer", "fridge freezer"],
  dryer: ["tumble dryer", "clothes dryer"],
  "oven-range": ["oven", "stove", "range", "cooker", "cooktop"],
  microwave: ["microwave oven"],
  "air-conditioner": ["air conditioning", "AC", "mini split", "mini-split"],
  "small-appliances": ["small appliance", "coffee maker", "toaster", "blender", "kettle", "vacuum"],
};

/** Minimal source-backed summaries only; no diagnostic graph nodes or internal evidence notes are sent to the client. */
export const triageIndex: TriageIndex = {
  brands: brands.map((brand) => ({
    slug: brand.slug,
    name: brand.name,
    aliases: [...(BRAND_ALIASES[brand.slug] ?? []), brand.slug],
  })),
  appliances: applianceCategories.map((appliance) => ({
    slug: appliance.slug,
    label: appliance.label,
    aliases: APPLIANCE_ALIASES[appliance.slug] ?? [],
  })),
  trees: searchIndex.flatMap((summary) => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === summary.id);
    if (!tree) return [];
    return [{
      id: tree.id,
      href: summary.href,
      brand: tree.brand,
      brandLabel: summary.brandLabel,
      brandAliases: tree.brandAliases ?? [],
      applianceType: tree.applianceType,
      applianceLabel: summary.applianceLabel,
      title: tree.title,
      summary: tree.summary,
      ...(tree.errorCode ? { errorCode: tree.errorCode } : {}),
      errorCodeAliases: summary.errorCodeAliases ?? [],
      symptomKeywords: tree.symptomKeywords,
      sources: tree.sources.map(({ title, publisher, url, verificationStatus }) => ({ title, publisher, url, verificationStatus })),
      checkedSourceCount: tree.sources.filter((source) => source.verificationStatus === "verified").length,
      sourceCount: tree.sources.length,
    }];
  }),
  codes: errorCodes.map((entry) => ({
    id: entry.id,
    href: getEntryPath(entry),
    brand: entry.brand,
    brandLabel: brandBySlug(entry.brand)?.name ?? entry.brand,
    appliance: entry.appliance,
    code: entry.code,
    aliases: entry.aliases ?? [],
    title: entry.title,
    meaning: entry.plainEnglishMeaning,
    source: {
      title: entry.source.title,
      publisher: entry.source.publisher,
      url: entry.source.url,
    },
  })),
};
