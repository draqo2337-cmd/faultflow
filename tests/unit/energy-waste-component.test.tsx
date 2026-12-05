import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import EnergyWastePage, { metadata } from "@/app/tools/energy-waste/page";
import { MarketProvider, MARKET_STORAGE_KEY } from "@/lib/market/market-context";

describe("standalone energy waste estimator", () => {
  it("has a discoverable canonical route with editable regional defaults and the fix-vs-replace link", async () => {
    window.localStorage.setItem(MARKET_STORAGE_KEY, "EU");
    render(<MarketProvider><EnergyWastePage /></MarketProvider>);

    expect(screen.getByRole("heading", { level: 1, name: "Estimate appliance energy waste" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Hidden Energy Waste" })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByLabelText("Rate preset")).toHaveValue("EU");
      expect(screen.getByLabelText(/Local rate \(EUR\/kWh\)/)).toHaveValue(0.3);
      expect(screen.getAllByText(/€[\d,.]+/).length).toBeGreaterThanOrEqual(2);
    });
    expect(screen.getByText(/not a current or local tariff/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Fix-vs-Replace Calculator" })).toHaveAttribute("href", "/fix-or-replace");
    expect(metadata.alternates).toMatchObject({ canonical: "/tools/energy-waste" });
  });
});
