import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { EmergencyMode } from "@/components/emergency/EmergencyMode";
import EmergencyPage, { metadata } from "@/app/emergency/page";
import { EMERGENCY_SCENARIOS, getEmergencyContact } from "@/lib/emergency/scenarios";
import { MarketProvider, useMarket } from "@/lib/market/market-context";

function MarketControl() {
  const { market, setMarket } = useMarket();
  return (
    <label>
      Test market
      <select aria-label="Test market" value={market} onChange={(event) => setMarket(event.currentTarget.value as "US" | "UK" | "EU")}>
        <option value="US">US</option><option value="UK">UK</option><option value="EU">EU</option>
      </select>
    </label>
  );
}

function EmergencyHarness() {
  return <MarketProvider><MarketControl /><EmergencyMode /></MarketProvider>;
}

describe("Emergency Mode scenarios and contact guidance", () => {
  it.each([
    ["water-leak", /Active water leak or flooding/i],
    ["smoke-fire", /Burning smell or visible smoke/i],
    ["gas-smell", /Gas smell near an oven or dryer/i],
    ["electrical-risk", /Sparks, breaker trip, or shock risk/i],
  ] as const)("shows a numbered immediate checklist for %s", async (id, title) => {
    const user = userEvent.setup();
    render(<EmergencyMode />);

    await user.click(screen.getByRole("button", { name: title }));
    const checklist = screen.getByRole("region", { name: new RegExp(`${id === "gas-smell" ? "Gas smell near an oven or dryer" : id === "water-leak" ? "Active water leak or flooding" : id === "smoke-fire" ? "Burning smell or visible smoke" : "Sparks, breaker trip, or shock risk"}: immediate steps`, "i") });
    expect(screen.getByRole("button", { name: title })).toHaveAttribute("aria-controls", "emergency-checklist");
    expect(within(checklist).getByRole("list")).toBeInTheDocument();
    expect(within(checklist).getAllByRole("listitem")).toHaveLength(4);
    expect(within(checklist).getByRole("link", { name: /Call/ })).toHaveAttribute("href", "tel:911");
  });

  it("shows the exact gas emergency contacts for US, UK, and EU markets", () => {
    expect(getEmergencyContact("US", "gas-smell")).toMatchObject({ number: "911", telephone: "911" });
    expect(getEmergencyContact("UK", "gas-smell")).toMatchObject({ number: "0800 111 999", telephone: "+44800111999", label: "National Gas Emergency Service" });
    expect(getEmergencyContact("EU", "gas-smell")).toMatchObject({ number: "112", telephone: "112" });
  });

  it("uses market emergency contacts for other immediate threats", () => {
    expect(getEmergencyContact("US", "smoke-fire").number).toBe("911");
    expect(getEmergencyContact("UK", "electrical-risk").number).toBe("999 or 112");
    expect(getEmergencyContact("EU", "water-leak").number).toBe("112");
  });

  it("supports keyboard scenario selection and announces the selected checklist relationship", async () => {
    const user = userEvent.setup();
    render(<EmergencyMode />);

    await user.tab();
    const waterScenario = screen.getByRole("button", { name: /Active water leak or flooding/i });
    expect(waterScenario).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(waterScenario).toHaveAttribute("aria-pressed", "true");
    expect(waterScenario).toHaveAttribute("aria-controls", "emergency-checklist");
    expect(screen.getByRole("region", { name: /immediate steps/i })).toBeInTheDocument();
  });

  it("updates the gas callout when the existing Market Selector state changes", async () => {
    const user = userEvent.setup();
    render(<EmergencyHarness />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Test market" }), "UK");
    await user.click(screen.getByRole("button", { name: /Gas smell near an oven or dryer/i }));

    expect(screen.getByText(/National Gas Emergency Service · 0800 111 999/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Call 0800 111 999" })).toHaveAttribute("href", "tel:+44800111999");
    expect(screen.getByText(/Market: United Kingdom/)).toBeInTheDocument();
  });

  it("contains no repair procedure and clearly directs users away from mains, gas, and electrical hazards", () => {
    const joined = EMERGENCY_SCENARIOS.flatMap((scenario) => [scenario.intro, ...scenario.steps]).join(" ").toLowerCase();
    expect(joined).toContain("do not troubleshoot a suspected gas leak");
    expect(joined).toContain("do not open the appliance");
    expect(joined).toContain("do not reset the breaker");
    expect(joined).toContain("qualified electrician");
    expect(joined).not.toMatch(/replace (?:the )?(?:wire|capacitor|gas valve|refrigerant)/);
  });

  it("keeps the once-safe bridge on the existing diagnostics route", () => {
    render(<EmergencyMode />);
    expect(screen.getByRole("link", { name: "Browse guided diagnostics" })).toHaveAttribute("href", "/diagnose");
  });

  it("serves the Emergency Mode page with canonical metadata and all four scenarios", () => {
    expect(metadata.alternates).toMatchObject({ canonical: "/emergency" });
    expect(metadata.openGraph?.images).toEqual(expect.arrayContaining([expect.objectContaining({ url: expect.stringMatching(/\/opengraph-image$/) })]));
    render(<EmergencyPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Get to safety first" })).toBeInTheDocument();
    for (const scenario of EMERGENCY_SCENARIOS) {
      expect(screen.getByRole("button", { name: new RegExp(scenario.title, "i") })).toBeInTheDocument();
    }
  });
});
