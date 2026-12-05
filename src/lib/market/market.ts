export const MARKETS = ["US", "UK", "EU"] as const;
export type Market = (typeof MARKETS)[number];
export type MarketCurrency = "USD" | "GBP" | "EUR";

export const MARKET_CURRENCY: Readonly<Record<Market, MarketCurrency>> = {
  US: "USD",
  UK: "GBP",
  EU: "EUR",
};

export const MARKET_LABEL: Readonly<Record<Market, string>> = {
  US: "United States",
  UK: "United Kingdom",
  EU: "European Union",
};

export const MARKET_CURRENCY_LABEL: Readonly<Record<Market, string>> = {
  US: "USD $",
  UK: "GBP £",
  EU: "EUR €",
};

export function isMarket(value: unknown): value is Market {
  return typeof value === "string" && MARKETS.some((market) => market === value);
}

export function getMarketSafetyGuidance(market: Market): string {
  if (market === "US") {
    return "In the United States, household circuits commonly include 120 V. Use a licensed technician for internal appliance electrical work.";
  }
  if (market === "UK") {
    return "UK household mains are nominally 230 V. Use a qualified electrician for fixed wiring and a qualified appliance technician for internal appliance repairs.";
  }
  return "EU household mains are nominally 230 V. Use a qualified electrician for fixed wiring and a qualified appliance technician for internal appliance repairs.";
}
