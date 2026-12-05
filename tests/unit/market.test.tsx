import { render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getMarketSafetyGuidance, isMarket, MARKET_CURRENCY, MARKET_CURRENCY_LABEL } from "@/lib/market/market";
import { MarketProvider, MARKET_STORAGE_KEY, useMarket } from "@/lib/market/market-context";

function MarketValue() {
  const { market } = useMarket();
  return <span data-testid="selected-market">{market}</span>;
}

describe("market context and regional copy", () => {
  it("maps supported markets to currency labels and rejects unknown persisted values", () => {
    expect(MARKET_CURRENCY).toEqual({ US: "USD", UK: "GBP", EU: "EUR" });
    expect(MARKET_CURRENCY_LABEL.EU).toBe("EUR €");
    expect(isMarket("UK")).toBe(true);
    expect(isMarket("CA")).toBe(false);
  });

  it("uses distinct, region-specific electrical safety wording", () => {
    expect(getMarketSafetyGuidance("US")).toMatch(/120 V.*licensed technician/i);
    expect(getMarketSafetyGuidance("UK")).toMatch(/230 V.*qualified electrician/i);
    expect(getMarketSafetyGuidance("EU")).toMatch(/230 V.*qualified electrician/i);
  });

  it("renders the US default on the server and restores the saved choice after hydration", async () => {
    window.localStorage.setItem(MARKET_STORAGE_KEY, "EU");
    const markup = renderToString(<MarketProvider><MarketValue /></MarketProvider>);
    expect(markup).toContain(">US</span>");

    render(<MarketProvider><MarketValue /></MarketProvider>);
    await waitFor(() => expect(screen.getByTestId("selected-market")).toHaveTextContent("EU"));
  });
});
