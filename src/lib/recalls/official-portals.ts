import type { Market } from "@/lib/market/market";

export interface OfficialRecallPortal {
  name: string;
  href: string;
  region: string;
}

/** Official search/listing destinations only; FaultFlow does not proxy or infer recall status. */
export const OFFICIAL_RECALL_PORTALS: Readonly<Record<Market, OfficialRecallPortal>> = {
  US: {
    name: "U.S. Consumer Product Safety Commission (CPSC) recalls",
    href: "https://www.cpsc.gov/Recalls",
    region: "United States",
  },
  UK: {
    name: "UK Office for Product Safety and Standards (OPSS) alerts and recalls",
    href: "https://www.gov.uk/product-safety-alerts-reports-recalls",
    region: "United Kingdom",
  },
  EU: {
    name: "EU Safety Gate product safety alerts",
    href: "https://ec.europa.eu/safety-gate-alerts/screen/search",
    region: "European Union",
  },
};

export function getOfficialRecallPortal(market: Market): OfficialRecallPortal {
  return OFFICIAL_RECALL_PORTALS[market];
}
