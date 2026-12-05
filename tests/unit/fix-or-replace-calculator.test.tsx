import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { searchParams, push } = vi.hoisted(() => ({
  searchParams: new URLSearchParams("repair=300&currency=GBP"),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams,
  useRouter: () => ({ push }),
  usePathname: () => "/fix-or-replace",
}));

import { FixOrReplaceCalculator } from "@/components/tools/FixOrReplaceCalculator";
import { MarketProvider, MARKET_STORAGE_KEY, useMarket } from "@/lib/market/market-context";

function MarketSwitcher() {
  const { setMarket } = useMarket();
  return <button type="button" onClick={() => setMarket("UK")}>Switch market to UK</button>;
}

beforeEach(() => {
  for (const key of ["handoff", "appliance", "brand", "code", "replace"]) searchParams.delete(key);
  searchParams.set("repair", "300");
  searchParams.set("currency", "GBP");
  push.mockReset();
});

describe("FixOrReplaceCalculator", () => {
  it("prefills the repair quote and currency from the URL", () => {
    render(<FixOrReplaceCalculator />);
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(300);
    expect(screen.getByRole("button", { name: "GBP" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { name: /Too close to call/i })).toBeInTheDocument();
  });

  it("keeps Pro Handoff values blank and withholds a verdict until required details are entered", () => {
    searchParams.delete("repair");
    searchParams.set("handoff", "diagnostic");
    searchParams.set("brand", "bosch");
    searchParams.set("code", "E24 / E25");
    searchParams.set("appliance", "dishwasher");
    searchParams.set("currency", "EUR");
    render(<FixOrReplaceCalculator />);

    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(null);
    expect(screen.getByLabelText(/New appliance price/)).toHaveValue(null);
    expect(screen.getByLabelText(/Delivery \/ installation/)).toHaveValue(null);
    expect(screen.getAllByText("Not entered")).toHaveLength(2);
    expect(screen.getByLabelText(/Monthly energy saving/)).toHaveValue(null);
    expect(screen.getByRole("button", { name: "EUR" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Dishwasher · E24 \/ E25/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No comparison yet" })).toBeInTheDocument();
    expect(screen.queryByText(/Over the next/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Reset example numbers/i })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Repair quote/), { target: { value: "280" } });
    fireEvent.change(screen.getByLabelText(/New appliance price/), { target: { value: "720" } });
    fireEvent.change(screen.getByLabelText(/Delivery \/ installation/), { target: { value: "65" } });
    fireEvent.change(screen.getByRole("slider", { name: /Age of the appliance/ }), { target: { value: "4" } });
    expect(screen.getByRole("heading", { name: "No comparison yet" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider", { name: /Expected service life/ }), { target: { value: "12" } });
    expect(screen.queryByRole("heading", { name: "No comparison yet" })).not.toBeInTheDocument();
    expect(screen.getByText(/Over the next/)).toBeInTheDocument();
  });

  it("uses the persisted market currency when the URL does not specify one", async () => {
    searchParams.delete("currency");
    window.localStorage.setItem(MARKET_STORAGE_KEY, "EU");
    render(<MarketProvider><FixOrReplaceCalculator /></MarketProvider>);

    await waitFor(() => expect(screen.getByRole("button", { name: "EUR" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(300);
  });

  it("clears currency-valued inputs and announces no conversion when the selected market changes", async () => {
    const user = userEvent.setup();
    searchParams.delete("currency");
    render(<MarketProvider><MarketSwitcher /><FixOrReplaceCalculator /></MarketProvider>);

    await user.click(screen.getByRole("button", { name: "Switch market to UK" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "GBP" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(0);
    expect(screen.getByLabelText(/New appliance price/)).toHaveValue(0);
    expect(screen.getByRole("status")).toHaveTextContent(/cost amounts were cleared.*no currency conversion/i);
  });

  it("clears currency-valued inputs when another tab changes the saved market", async () => {
    searchParams.delete("currency");
    render(<MarketProvider><FixOrReplaceCalculator /></MarketProvider>);

    await waitFor(() => expect(screen.getByRole("button", { name: "USD" })).toHaveAttribute("aria-pressed", "true"));
    await act(async () => {
      window.localStorage.setItem(MARKET_STORAGE_KEY, "UK");
      window.dispatchEvent(new StorageEvent("storage", { key: MARKET_STORAGE_KEY, newValue: "UK" }));
    });

    await waitFor(() => expect(screen.getByRole("button", { name: "GBP" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(0);
    expect(screen.getByLabelText(/New appliance price/)).toHaveValue(0);
    expect(screen.getByRole("status")).toHaveTextContent(/cost amounts were cleared.*no currency conversion/i);
  });

  it("preserves a zero repair quote and EUR from the quote-check link", () => {
    searchParams.set("repair", "0");
    searchParams.set("currency", "EUR");
    render(<FixOrReplaceCalculator />);
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(0);
    expect(screen.getByRole("button", { name: "EUR" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByText(/€/).length).toBeGreaterThan(0);
  });

  it("switches currency and formats the comparison in that currency", async () => {
    const user = userEvent.setup();
    render(<FixOrReplaceCalculator />);
    expect(screen.getAllByText(/£/).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "USD" }));
    expect(screen.getByRole("button", { name: "USD" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Repair quote \(USD\)/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(0);
    expect(screen.getByRole("status")).toHaveTextContent(/no currency conversion was performed/i);
  });

  it("recommends repair for a cheap repair against an expensive replacement", async () => {
    const user = userEvent.setup();
    render(<FixOrReplaceCalculator />);
    const replacement = screen.getByLabelText(/New appliance price/);
    await user.clear(replacement);
    await user.type(replacement, "2000");
    expect(screen.getByRole("heading", { name: /Repairing looks like the better bet/i })).toBeInTheDocument();
  });

  it("recommends replacement when the repair exceeds the replacement price", async () => {
    const user = userEvent.setup();
    render(<FixOrReplaceCalculator />);
    const repair = screen.getByLabelText(/Repair quote/);
    await user.clear(repair);
    await user.type(repair, "5000");
    expect(screen.getByRole("heading", { name: /Replacement is the stronger case/i })).toBeInTheDocument();
  });

  it("resets to the documented example numbers", async () => {
    const user = userEvent.setup();
    render(<FixOrReplaceCalculator />);
    await user.click(screen.getByRole("button", { name: /Reset example numbers/i }));
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(150);
  });

  it("explains the assumptions", () => {
    render(<FixOrReplaceCalculator />);
    expect(screen.getByText(/How the estimate works/i)).toBeInTheDocument();
    expect(screen.getByText(/price promise or financial advice/i)).toBeInTheDocument();
  });

  it("estimates hidden energy waste and applies its monthly saving in the selected currency", async () => {
    const user = userEvent.setup();
    render(<FixOrReplaceCalculator />);

    expect(document.getElementById("energy-waste")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Appliance type"), "air-conditioner");
    await user.selectOptions(screen.getByLabelText("Rate preset"), "UK");

    expect(screen.getByLabelText(/Annual appliance use \(kWh\/year\)/)).toHaveValue(2000);
    expect(screen.getByLabelText(/Local rate \(GBP\/kWh\)/)).toHaveValue(0.26);
    expect(screen.getByText("200 kWh")).toBeInTheDocument();
    expect(screen.getByText("£52.00")).toBeInTheDocument();
    expect(screen.getByText("£260.00")).toBeInTheDocument();

    screen.getByRole("button", { name: /Apply Energy Savings/i }).focus();
    await user.keyboard("{Enter}");

    expect(screen.getByRole("button", { name: "GBP" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText(/Monthly energy saving from new \(GBP\)/)).toHaveValue(4.33);
    expect(screen.getByRole("status")).toHaveTextContent("Applied £4.33 per month");
  });
});
