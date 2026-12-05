import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DiagnosticTreePage, { generateStaticParams as treeParams } from "@/app/diagnose/[brand]/[appliance]/[slug]/page";
import ErrorCodePage from "@/app/error-codes/[brand]/[code]/page";
import { errorCodes, findErrorCode } from "@/data/error-codes";
import { BRAND_DISPLAY, diagnosticTrees, getTree, getTreesForBrandAppliance } from "@/data/trees";
import type { DiagnosticNode, DiagnosticTree } from "@/types/diagnostic";

const phase3TreeIds = [
  "lg-dryer-flow-sense-restriction",
  "whirlpool-maytag-dryer-airflow-not-drying",
  "bosch-siemens-heat-pump-dryer-filter-container",
  "samsung-refrigerator-22e-22c-fan-error",
  "whirlpool-kitchenaid-fridge-warm-section",
  "ge-frigidaire-oven-f10-f2-model-scope",
  "panasonic-lg-samsung-microwave-no-heat-h97-h98",
];

function terminalTypes(tree: DiagnosticTree, startNodeId: string): string[] {
  const pending = [startNodeId];
  const visited = new Set<string>();
  const terminals: string[] = [];

  while (pending.length > 0) {
    const nodeId = pending.pop()!;
    if (visited.has(nodeId)) continue;
    visited.add(nodeId);
    const node = tree.nodes[nodeId];
    if (node.type === "safety_gate") pending.push(node.nextNodeId);
    else if (node.type === "question") pending.push(...node.options.map((option) => option.nextNodeId));
    else terminals.push(node.type);
  }

  return terminals;
}

function node(tree: DiagnosticTree, id: string): DiagnosticNode {
  const result = tree.nodes[id];
  if (!result) throw new Error(`Missing node ${tree.id}/${id}`);
  return result;
}

describe("Phase 3 non-washer diagnostic trees", () => {
  it("adds seven sourced trees to the 15-tree baseline and preserves the catalog count", () => {
    expect(diagnosticTrees).toHaveLength(30);
    expect(errorCodes).toHaveLength(453);
    const added = diagnosticTrees.filter((tree) => phase3TreeIds.includes(tree.id));
    expect(added).toHaveLength(7);

    for (const tree of added) {
      expect(tree.sources.length, tree.id).toBeGreaterThan(0);
      expect(tree.sources.every((source) => source.verificationStatus === "verified" && source.url.startsWith("https://")), tree.id).toBe(true);
      expect(tree.verificationStatus, tree.id).toBe("needs_review");
      expect(tree.humanReview, tree.id).toBeUndefined();
      expect(Number.isInteger(tree.estimatedTimeMinutes) && tree.estimatedTimeMinutes > 0, tree.id).toBe(true);
      const sourceIds = new Set(tree.sources.map((source) => source.id));
      for (const candidate of Object.values(tree.nodes)) {
        if (candidate.type !== "safety_gate") {
          expect(candidate.sourceRefIds.length, `${tree.id}/${candidate.id}`).toBeGreaterThan(0);
          expect(candidate.sourceRefIds.every((id) => sourceIds.has(id)), `${tree.id}/${candidate.id}`).toBe(true);
        }
      }
    }
  });

  it("registers brand aliases as unique routes with one canonical tree URL each", async () => {
    const aliases = [
      { brand: "maytag", appliance: "dryer", slug: "af-not-drying-airflow", canonical: "whirlpool" },
      { brand: "siemens", appliance: "dryer", slug: "clean-filter-container-message", canonical: "bosch" },
      { brand: "kitchenaid", appliance: "refrigerator", slug: "warm-fridge-cold-freezer", canonical: "whirlpool" },
      { brand: "frigidaire", appliance: "oven", slug: "f10-f2-model-scoped", canonical: "ge" },
      { brand: "lg", appliance: "microwave", slug: "not-heating-h97-h98-safety", canonical: "panasonic" },
      { brand: "samsung", appliance: "microwave", slug: "not-heating-h97-h98-safety", canonical: "panasonic" },
    ];

    for (const alias of aliases) {
      const tree = getTree(alias.brand, alias.appliance, alias.slug);
      expect(tree?.brand).toBe(alias.canonical);
      expect(getTreesForBrandAppliance(alias.brand, alias.appliance).some((entry) => entry.id === tree?.id)).toBe(true);
    }

    const params = await treeParams();
    const routeKeys = params.map(({ brand, appliance, slug }) => `${brand}/${appliance}/${slug}`);
    expect(new Set(routeKeys).size).toBe(routeKeys.length);
    expect(params).toHaveLength(40);
    expect(params).toContainEqual({ brand: "panasonic", appliance: "microwave", slug: "not-heating-h97-h98-safety" });
    expect(params).toContainEqual({ brand: "maytag", appliance: "dryer", slug: "af-not-drying-airflow" });
    expect(BRAND_DISPLAY.panasonic).toBe("Panasonic");
  });

  it("links only documented catalog entries to the matching shared trees", () => {
    const expected = [
      { brand: "whirlpool", slug: "af", treeSlug: "af-not-drying-airflow" },
      { brand: "maytag", slug: "f4-e3", treeSlug: "af-not-drying-airflow" },
      { brand: "samsung", slug: "22e-22c", treeSlug: "22e-22c-fridge-fan" },
      { brand: "ge", slug: "f2-or-f20", treeSlug: "f10-f2-model-scoped" },
      { brand: "frigidaire", slug: "f10", treeSlug: "f10-f2-model-scoped" },
    ];
    for (const item of expected) {
      const entry = findErrorCode(item.brand, item.slug);
      expect(entry?.linkedTreeSlug).toBe(item.treeSlug);
      expect(diagnosticTrees.some((tree) => tree.slug === item.treeSlug), item.brand).toBe(true);
    }

    expect(findErrorCode("lg", "h97")).toBeUndefined();
    expect(findErrorCode("samsung", "h97")).toBeUndefined();
    expect(findErrorCode("panasonic", "h97")).toBeUndefined();
    expect(findErrorCode("lg", "f10")?.linkedTreeSlug).toBeNull();
  });

  it("renders code-to-tree and tree-to-code navigation for shared brand-scoped trees", async () => {
    const codePage = await ErrorCodePage({
      params: Promise.resolve({ brand: "frigidaire", code: "f10" }),
    });
    const { unmount: unmountCode } = render(codePage);
    expect(screen.getByRole("link", { name: /Open the interactive diagnostic/ })).toHaveAttribute(
      "href",
      "/diagnose/ge/oven/f10-f2-model-scoped",
    );
    unmountCode();

    const treePage = await DiagnosticTreePage({
      params: Promise.resolve({ brand: "ge", appliance: "oven", slug: "f10-f2-model-scoped" }),
    });
    render(treePage);
    expect(screen.getByRole("link", { name: /GE Appliances F2 or F20 guide/ })).toHaveAttribute(
      "href",
      "/error-codes/ge/f2-or-f20",
    );
    expect(screen.getByRole("link", { name: /Frigidaire F10 guide/ })).toHaveAttribute(
      "href",
      "/error-codes/frigidaire/f10",
    );
  });

  it("preserves exact model and brand scope for dryer messages and error codes", () => {
    const lgDryer = diagnosticTrees.find((tree) => tree.id === "lg-dryer-flow-sense-restriction")!;
    const boschDryer = diagnosticTrees.find((tree) => tree.id === "bosch-siemens-heat-pump-dryer-filter-container")!;
    const samsungFridge = diagnosticTrees.find((tree) => tree.id === "samsung-refrigerator-22e-22c-fan-error")!;
    const microwave = diagnosticTrees.find((tree) => tree.id === "panasonic-lg-samsung-microwave-no-heat-h97-h98")!;

    expect(lgDryer.summary).toMatch(/do not list every compatible model/i);
    expect(node(lgDryer, "q-gas-d80").type).toBe("question");
    expect(boschDryer.compatibleModelPrefixes.map((entry) => entry.prefix)).toEqual([
      "WTY87H81FG", "WTH83F80CH", "WT4HY790GB", "WT4HXEL9DN", "WTG865H4UC", "WT45W460IN",
    ]);
    expect(samsungFridge.compatibleModelPrefixes).toEqual([]);
    expect(samsungFridge.summary).toMatch(/do not identify compatible models/i);
    expect(microwave.compatibleModelPrefixes.map((entry) => entry.prefix)).toContain("NN-SN76LS");
    expect(microwave.compatibleModelPrefixes).toHaveLength(5);
    expect(microwave.summary).toMatch(/do not establish those codes for their models/i);
  });

  it("keeps Phase 3 source claims narrow and the reviewed safety guidance explicit", () => {
    const lgDryer = diagnosticTrees.find((tree) => tree.id === "lg-dryer-flow-sense-restriction")!;
    const maytagDryer = diagnosticTrees.find((tree) => tree.id === "whirlpool-maytag-dryer-airflow-not-drying")!;
    const boschDryer = diagnosticTrees.find((tree) => tree.id === "bosch-siemens-heat-pump-dryer-filter-container")!;
    const samsungFridge = diagnosticTrees.find((tree) => tree.id === "samsung-refrigerator-22e-22c-fan-error")!;
    const whirlpoolFridge = diagnosticTrees.find((tree) => tree.id === "whirlpool-kitchenaid-fridge-warm-section")!;
    const oven = diagnosticTrees.find((tree) => tree.id === "ge-frigidaire-oven-f10-f2-model-scope")!;
    const microwave = diagnosticTrees.find((tree) => tree.id === "panasonic-lg-samsung-microwave-no-heat-h97-h98")!;

    const lgVentQuestion = node(lgDryer, "q-visible-duct");
    const lgVentOutcome = node(lgDryer, "r-correct-visible-duct");
    if (lgVentQuestion.type !== "question" || lgVentOutcome.type !== "resolution_diy") {
      throw new Error("Expected LG external vent check and limited DIY outcome");
    }
    expect(lgVentQuestion.prompt).toMatch(/exterior vent flapper/i);
    expect(lgVentQuestion.howToCheck?.join(" ")).toMatch(/do not touch it or reach into the outlet/i);
    expect(lgVentOutcome.steps.join(" ")).toMatch(/do not force a flapper/i);

    const maytagLoadSource = maytagDryer.sources.find((source) => source.id === "maytag-dryer-load-guide");
    const maytagLoadQuestion = node(maytagDryer, "q-load-cycle");
    const maytagLoadOutcome = node(maytagDryer, "r-adjust-load");
    if (maytagLoadQuestion.type !== "question" || maytagLoadOutcome.type !== "resolution_diy") {
      throw new Error("Expected Maytag load question and user-level outcome");
    }
    expect(maytagLoadSource?.url).toBe("https://producthelp.maytag.com/Laundry/Dryers/Product_Info/Dryer_Tips_and_Tricks/Properly_Loading_a_Dryer");
    expect(maytagLoadQuestion.sourceRefIds).toContain("maytag-dryer-load-guide");
    expect(maytagLoadOutcome.sourceRefIds).toContain("maytag-dryer-load-guide");

    const boschPrompt = node(boschDryer, "q-prompt-type");
    if (boschPrompt.type !== "question") throw new Error("Expected Bosch model-specific prompt question");
    const rinseOption = boschPrompt.options.find((option) => /WTY87H81FG manual.*automatic heat-exchanger rinse/i.test(option.label));
    expect(rinseOption).toBeDefined();
    const rinseOutcome = node(boschDryer, rinseOption!.nextNodeId);
    if (rinseOutcome.type !== "resolution_diy") throw new Error("Expected model-specific Bosch status outcome");
    expect(rinseOutcome.sourceRefIds).toEqual(["bosch-wty87h81fg-manual"]);

    const samsungModelQuestion = node(samsungFridge, "q-code-model");
    if (samsungModelQuestion.type !== "question") throw new Error("Expected Samsung model confirmation question");
    expect(samsungModelQuestion.sourceRefIds).toContain("samsung-fridge-manual-lookup");
    expect(samsungFridge.sources.find((source) => source.id === "samsung-fridge-manual-lookup")?.url).toBe("https://www.samsung.com/us/support/downloads/");

    const fridgeSealQuestion = node(whirlpoolFridge, "q-door-seal");
    if (fridgeSealQuestion.type !== "question") throw new Error("Expected refrigerator door-seal question");
    expect(fridgeSealQuestion.sourceRefIds).toContain("kitchenaid-door-sealing");
    expect(fridgeSealQuestion.sourceRefIds).not.toContain("whirlpool-top-freezer-airflow-control");
    expect(whirlpoolFridge.sources.some((source) => source.id === "whirlpool-top-freezer-airflow-control")).toBe(false);

    const geService = node(oven, "r-ge-service");
    if (geService.type !== "resolution_pro") throw new Error("Expected GE Pro service outcome");
    expect(geService.summary).toMatch(/switch off the oven circuit breaker and leave it off until serviced/i);
    expect(geService.summary).toMatch(/if there is gas odor, do not operate switches/i);

    const panasonicService = node(microwave, "r-panasonic-hv-service");
    if (panasonicService.type !== "resolution_pro") throw new Error("Expected Panasonic authorized-service outcome");
    expect(panasonicService.sourceRefIds).toEqual(["panasonic-sn75-sn76-manual", "panasonic-sn67-sn686-manual"]);
    const noHeatQuestion = node(microwave, "q-normal-controls");
    if (noHeatQuestion.type !== "question") throw new Error("Expected microwave normal-controls question");
    expect(noHeatQuestion.sourceRefIds).toContain("samsung-microwave-no-heat");
    expect(noHeatQuestion.sourceRefIds).not.toContain("panasonic-h97-h98-au");
    expect(noHeatQuestion.sourceRefIds).not.toContain("lg-microwave-no-heat");
    const microwaveCodeQuestion = node(microwave, "q-code");
    if (microwaveCodeQuestion.type !== "question") throw new Error("Expected microwave brand/code scope question");
    expect(microwaveCodeQuestion.sourceRefIds).toContain("lg-microwave-no-heat");
    expect(microwaveCodeQuestion.sourceRefIds).toContain("samsung-microwave-code-guide");
  });

  it("hard-stops Panasonic H97/H98, severe dryer restriction, gas exceptions, and oven out-of-scope cases", () => {
    const dryer = diagnosticTrees.find((tree) => tree.id === "lg-dryer-flow-sense-restriction")!;
    const oven = diagnosticTrees.find((tree) => tree.id === "ge-frigidaire-oven-f10-f2-model-scope")!;
    const microwave = diagnosticTrees.find((tree) => tree.id === "panasonic-lg-samsung-microwave-no-heat-h97-h98")!;
    const dryerGas = node(dryer, "q-gas-d80");
    const dryerSevere = node(dryer, "q-severity");
    const ovenScope = node(oven, "q-brand-code");
    const microwaveCode = node(microwave, "q-code");

    expect(dryerGas.type).toBe("question");
    if (dryerGas.type !== "question") throw new Error("Expected gas-dryer scope question");
    expect(dryerGas.options.find((option) => /gas dryer/i.test(option.label))?.nextNodeId).toBe("r-gas-service");
    expect(dryerSevere.type).toBe("question");
    if (dryerSevere.type !== "question") throw new Error("Expected severe-restriction question");
    expect(dryerSevere.options.find((option) => /severe/i.test(option.label))?.nextNodeId).toBe("r-severe-vent");

    expect(ovenScope.type).toBe("question");
    if (ovenScope.type !== "question") throw new Error("Expected brand/code scope question");
    expect(ovenScope.options.find((option) => /other code/i.test(option.label))?.nextNodeId).toBe("r-out-of-scope");
    expect(terminalTypes(oven, "r-out-of-scope")).toEqual(["resolution_pro"]);

    expect(microwaveCode.type).toBe("question");
    if (microwaveCode.type !== "question") throw new Error("Expected microwave code question");
    const panasonicCode = microwaveCode.options.find((option) => /Panasonic H97\/H98/i.test(option.label));
    expect(panasonicCode).toBeDefined();
    expect(terminalTypes(microwave, panasonicCode!.nextNodeId)).toEqual(["resolution_pro"]);
    expect(microwave.safetyPrerequisites.join(" ")).toMatch(/never open the cabinet/i);
    expect(microwave.safetyPrerequisites.join(" ")).toMatch(/even when unplugged/i);
    expect(microwave.safetyPrerequisites.join(" ")).toMatch(/high-voltage/i);
  });
});
