import type { CatalogAppliance } from "@/types/catalog";
import type { ApplianceType, DiagnosticTree } from "@/types/diagnostic";
import { MARKET_CURRENCY, type Market } from "@/lib/market/market";

const CATALOG_APPLIANCE: Record<ApplianceType, CatalogAppliance> = {
  washer: "washing-machine",
  dishwasher: "dishwasher",
  dryer: "dryer",
  refrigerator: "refrigerator",
  oven: "oven-range",
  microwave: "microwave",
  air_conditioner: "air-conditioner",
  small_appliance: "small-appliances",
};

export interface ProHandoffLinks {
  quoteCheck: string;
  warrantyRights: string;
  fixOrReplace: string;
}

/**
 * Carry verified diagnostic context to the existing tools without guessing a
 * failed part, model number, repair price, purchase date, or warranty result.
 */
export function buildProHandoffLinks(tree: DiagnosticTree, market: Market): ProHandoffLinks {
  const appliance = CATALOG_APPLIANCE[tree.applianceType];
  const currency = MARKET_CURRENCY[market];
  const code = tree.errorCode?.trim() || tree.title;
  const issue = `${tree.errorCode ? `${tree.errorCode}: ` : ""}${tree.title}`;

  const quoteParams = new URLSearchParams({ appliance, brand: tree.brand, code, currency });
  const warrantyParams = new URLSearchParams({
    region: market,
    brand: tree.brand,
    appliance,
    issue,
  });
  const fixParams = new URLSearchParams({ appliance, brand: tree.brand, code, currency, handoff: "diagnostic" });

  return {
    quoteCheck: `/tools/quote-check?${quoteParams.toString()}`,
    warrantyRights: `/tools/warranty-rights?${warrantyParams.toString()}`,
    fixOrReplace: `/fix-or-replace?${fixParams.toString()}`,
  };
}
