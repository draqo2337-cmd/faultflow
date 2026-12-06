import { describe, expect, it } from "vitest";
import { getOfficialRecallPortal } from "@/lib/recalls/official-portals";

describe("official appliance recall portals", () => {
  it("maps each supported market to its official public safety registry", () => {
    expect(getOfficialRecallPortal("US")).toMatchObject({
      name: expect.stringContaining("CPSC"),
      href: "https://www.cpsc.gov/Recalls",
      region: "United States",
    });
    expect(getOfficialRecallPortal("UK")).toMatchObject({
      name: expect.stringContaining("OPSS"),
      href: "https://www.gov.uk/product-safety-alerts-reports-recalls",
      region: "United Kingdom",
    });
    expect(getOfficialRecallPortal("EU")).toMatchObject({
      name: expect.stringContaining("Safety Gate"),
      href: "https://ec.europa.eu/safety-gate-alerts/screen/search",
      region: "European Union",
    });
  });

  it("does not attach model numbers or claim that a portal search has already run", () => {
    for (const market of ["US", "UK", "EU"] as const) {
      const portal = getOfficialRecallPortal(market);
      expect(new URL(portal.href).search).toBe("");
      expect(portal.href).not.toMatch(/model|brand|search=/i);
    }
  });
});
