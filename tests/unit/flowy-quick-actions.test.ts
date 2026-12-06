import { describe, expect, it } from "vitest";
import { getFlowyQuickActions } from "@/lib/mascot/flowy-quick-actions";
import { triageIndex } from "@/lib/search/triage-index";

describe("Flowy route-aware quick actions", () => {
  it("offers the three homepage shortcuts with localized message keys", () => {
    expect(getFlowyQuickActions("/").map((action) => action.labelKey)).toEqual([
      "flowy.quickAction.countBlinkingLeds",
      "flowy.quickAction.repairQuote",
      "flowy.quickAction.modelNumber",
    ]);
  });

  it("prefills quote and repair-or-replace tools for a known error code and links a matching tree", () => {
    const code = triageIndex.codes.find((record) => record.href === "/error-codes/bosch/e18");
    expect(code).toBeDefined();
    const actions = getFlowyQuickActions(code!.href);
    const quote = actions.find((action) => action.id === "quote-code");
    const calculator = actions.find((action) => action.id === "fix-or-replace");
    const guided = actions.find((action) => action.id === "guided-check");
    expect(quote?.kind).toBe("link");
    expect(calculator?.kind).toBe("link");
    expect(guided?.kind).toBe("link");
    expect(quote?.labelKey).toBe("flowy.quickAction.quoteForCode");
    expect(calculator?.labelKey).toBe("flowy.quickAction.fixOrReplace");
    expect(guided?.labelKey).toBe("flowy.quickAction.guidedCheck");
    if (quote?.kind !== "link" || calculator?.kind !== "link" || guided?.kind !== "link") throw new Error("expected local route actions");
    const quoteUrl = new URL(quote.href, "https://faultflow.test");
    expect(quoteUrl.pathname).toBe("/tools/quote-check");
    expect(quoteUrl.searchParams.get("appliance")).toBe(code!.appliance);
    expect(quoteUrl.searchParams.get("brand")).toBe(code!.brandLabel);
    expect(quoteUrl.searchParams.get("code")).toBe(code!.code);
    expect(calculator.href).toContain("/fix-or-replace?");
    expect(guided.href).toMatch(/^\/diagnose\//);
  });

  it("tailors diagnostic shortcuts and keeps copy-brief as an explicit action", () => {
    const tree = triageIndex.trees[0];
    const actions = getFlowyQuickActions(tree.href);
    expect(actions.map((action) => action.labelKey)).toEqual([
      "flowy.quickAction.fairRepairCost",
      "flowy.quickAction.copyTechnicianBrief",
      "flowy.quickAction.modelFinder",
    ]);
    expect(actions[1]).toMatchObject({ kind: "copy-technician-brief", id: "copy-technician-brief" });
    expect(actions[0]).toMatchObject({ kind: "link", href: expect.stringContaining("/tools/quote-check?") });
  });

  it("uses useful generic actions on tools, hubs, and unknown code routes", () => {
    for (const path of ["/tools", "/about", "/error-codes/unknown/fake"]) {
      expect(getFlowyQuickActions(path).map((action) => action.labelKey)).toEqual([
        "flowy.quickAction.findProblem",
        "flowy.quickAction.appliancesQr",
        "flowy.quickAction.emergency",
      ]);
    }
  });
});
