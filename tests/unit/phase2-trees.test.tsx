import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DiagnosticTreePage, { generateStaticParams as treeParams } from "@/app/diagnose/[brand]/[appliance]/[slug]/page";
import { SourceVerificationPanel } from "@/components/diagnostic/SourceVerificationPanel";
import ErrorCodePage from "@/app/error-codes/[brand]/[code]/page";
import { errorCodes, findErrorCode, getEntryPath } from "@/data/error-codes";
import { diagnosticTrees, getTree, getTreesForBrandAppliance, listBrandApplianceCombos } from "@/data/trees";
import type { DiagnosticTree } from "@/types/diagnostic";

const phase2TreeIds = [
  "miele-washer-f11-drainage",
  "beko-washer-e18-h7-model-check",
  "electrolux-aeg-washer-e20-drainage",
  "hotpoint-indesit-washer-f05-drainage",
  "bosch-siemens-dishwasher-e24-e25-drainage",
  "miele-dishwasher-f70-waterproof",
  "beko-dishwasher-e01-overflow",
  "electrolux-zanussi-dishwasher-i20-i30-triage",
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

describe("Phase 2 EU/UK diagnostic trees", () => {
  it("retains eight Phase 2 trees alongside the 15-tree baseline and Phase 3 additions", () => {
    expect(diagnosticTrees).toHaveLength(30);
    const phase2Trees = diagnosticTrees.filter((tree) => phase2TreeIds.includes(tree.id));
    expect(phase2Trees).toHaveLength(8);
    expect(errorCodes).toHaveLength(400);

    for (const tree of phase2Trees) {
      expect(tree.sources.length, tree.id).toBeGreaterThan(0);
      expect(tree.sources.every((source) => source.verificationStatus === "verified" && source.url.startsWith("https://")), tree.id).toBe(true);
      expect(tree.verificationStatus, tree.id).toBe("needs_review");
      expect(tree.humanReview, tree.id).toBeUndefined();
      expect(Number.isInteger(tree.estimatedTimeMinutes) && tree.estimatedTimeMinutes > 0, tree.id).toBe(true);
      for (const node of Object.values(tree.nodes)) {
        if (node.type === "question") {
          expect(node.sourceRefIds.length, `${tree.id}/${node.id}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("labels source evidence without implying technical review or technician sign-off", () => {
    const tree = getTree("miele", "washer", "f11-drainage");
    expect(tree).toBeDefined();
    render(<SourceVerificationPanel tree={tree!} />);
    expect(screen.getByText(/Source checks complete · \d+\/\d+/)).toBeInTheDocument();
    expect(screen.queryByText("Manufacturer-Sourced")).not.toBeInTheDocument();
    expect(screen.queryByText("Source check needed")).not.toBeInTheDocument();
    expect(screen.queryByText(/Pending review|Pending technical review|Verified sources/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Field-Verified")).not.toBeInTheDocument();
  });

  it("removes only the duplicate Bosch E18 sidebar list and retains other trees' safety prerequisites", async () => {
    const boschPage = await DiagnosticTreePage({
      params: Promise.resolve({ brand: "bosch", appliance: "washer", slug: "e18-not-draining" }),
    });
    const boschView = render(boschPage);
    const boschAside = boschView.container.querySelector('aside[aria-label="Diagnostic information"]');
    expect(boschAside?.textContent).not.toContain("Safety prerequisites");
    expect(boschView.getByRole("checkbox", { name: "Washer unplugged from mains power" })).toBeInTheDocument();
    expect(boschView.getByRole("checkbox", { name: "Both water supply valves turned off" })).toBeInTheDocument();
    expect(boschView.getByRole("checkbox", { name: "Towels and a shallow pan placed under the service flap" })).toBeInTheDocument();
    boschView.unmount();

    const lgPage = await DiagnosticTreePage({
      params: Promise.resolve({ brand: "lg", appliance: "washer", slug: "ue-unbalanced-load" }),
    });
    const lgView = render(lgPage);
    const lgAside = lgView.container.querySelector('aside[aria-label="Diagnostic information"]');
    expect(lgAside?.textContent).toContain("Safety prerequisites");
    expect(lgAside?.textContent).toContain("No tools needed until the rear-inspection safety gate");
  });

  it("exposes each manufacturer/model alias while retaining a single canonical tree URL", async () => {
    const aliases = [
      { brand: "aeg", appliance: "washer", slug: "e20-drainage", canonical: "electrolux" },
      { brand: "indesit", appliance: "washer", slug: "f05-drainage", canonical: "hotpoint" },
      { brand: "siemens", appliance: "dishwasher", slug: "e24-e25-drainage", canonical: "bosch" },
      { brand: "zanussi", appliance: "dishwasher", slug: "i20-i30-drain-or-leak", canonical: "electrolux" },
    ];

    for (const alias of aliases) {
      const tree = getTree(alias.brand, alias.appliance, alias.slug);
      expect(tree?.brand).toBe(alias.canonical);
      expect(getTreesForBrandAppliance(alias.brand, alias.appliance).some((entry) => entry.id === tree?.id)).toBe(true);
      expect(listBrandApplianceCombos()).toContainEqual({ brand: alias.brand, appliance: alias.appliance });
    }

    const params = await treeParams();
    const routeKeys = params.map(({ brand, appliance, slug }) => `${brand}/${appliance}/${slug}`);
    expect(new Set(routeKeys).size).toBe(routeKeys.length);
    expect(params).toHaveLength(40);
    expect(params).toContainEqual({ brand: "aeg", appliance: "washer", slug: "e20-drainage" });
    expect(params).toContainEqual({ brand: "siemens", appliance: "dishwasher", slug: "e24-e25-drainage" });
  });

  it("keeps Beko E18 limited to the two cited models and does not invent an H7 catalog entry", () => {
    const tree = getTree("beko", "washer", "e18-h7-model-check");
    const code = findErrorCode("beko", "e18");
    expect(tree?.safetyPrerequisites.join(" ")).toMatch(/B5W5841AW and BMW89DB/);
    expect(tree?.summary).toMatch(/H7 was not verified/i);
    expect(code?.models).toEqual(expect.arrayContaining(["B5W5841AW", "BMW89DB"]));
    expect(code?.modelScopeConfidence).toBe("model_series_cited");
    expect(findErrorCode("beko", "h7")).toBeUndefined();
    expect(errorCodes.some((entry) => entry.brand === "beko" && entry.code.trim().toUpperCase() === "H7")).toBe(false);
  });

  it("keeps Miele F70, Beko E01, and the Electrolux/Zanussi i30 branch at a Pro Hard-Stop", () => {
    const mieleF70 = getTree("miele", "dishwasher", "f70-waterproof-system");
    const bekoE01 = getTree("beko", "dishwasher", "e01-overflow-hard-stop");
    const electroluxI20I30 = getTree("electrolux", "dishwasher", "i20-i30-drain-or-leak");
    expect(mieleF70).toBeDefined();
    expect(bekoE01).toBeDefined();
    expect(electroluxI20I30).toBeDefined();
    expect(bekoE01!.sources.map((source) => source.id)).toContain("beko-dishwasher-e01-bdin37550wp");
    const bekoModelQuestion = bekoE01!.nodes["q-beko-e01-model"];
    expect(bekoModelQuestion.type).toBe("question");
    if (bekoModelQuestion.type !== "question") throw new Error("Expected the Beko E01 model-scope question");
    expect(bekoModelQuestion.prompt).toMatch(/BDIN37550WP/);
    expect(new Set(terminalTypes(mieleF70!, mieleF70!.startNodeId))).toEqual(new Set(["resolution_pro"]));
    expect(new Set(terminalTypes(bekoE01!, bekoE01!.startNodeId))).toEqual(new Set(["resolution_pro"]));

    const codeQuestion = electroluxI20I30!.nodes["q-i20-i30-code"];
    expect(codeQuestion.type).toBe("question");
    if (codeQuestion.type !== "question") throw new Error("Expected the i20/i30 code question");
    const i30Branch = codeQuestion.options.find((option) => /i30/i.test(option.label));
    expect(i30Branch).toBeDefined();
    expect(new Set(terminalTypes(electroluxI20I30!, i30Branch!.nextNodeId))).toEqual(new Set(["resolution_pro"]));
  });

  it("links all Phase 2 code guides to a registered tree and generates unique code routes", async () => {
    const phase2Entries = errorCodes.filter((entry) => entry.linkedTreeSlug && phase2TreeIds.includes(entry.linkedTreeSlug));
    expect(phase2Entries).toHaveLength(16);
    for (const entry of phase2Entries) {
      expect(getEntryPath(entry)).toBe(`/error-codes/${entry.brand}/${entry.slug}`);
      expect(diagnosticTrees.some((tree) => tree.id === entry.linkedTreeSlug || tree.slug === entry.linkedTreeSlug), entry.id).toBe(true);
    }

    const mieleF11 = findErrorCode("miele", "f11-washing-machine");
    expect(mieleF11?.id).toBe("miele-washing-machine-f11");
    const codePage = await ErrorCodePage({
      params: Promise.resolve({ brand: "miele", code: "f11-washing-machine" }),
    });
    const { unmount: unmountCode } = render(codePage);
    expect(screen.getByRole("link", { name: /Open the interactive diagnostic/ })).toHaveAttribute(
      "href",
      "/diagnose/miele/washer/f11-drainage",
    );
    unmountCode();

    const codeRoutes = phase2Entries.map((entry) => `${entry.brand}/${entry.slug}`);
    expect(new Set(codeRoutes).size).toBe(codeRoutes.length);
  });

  it("links an interactive tree back to its code guide", async () => {
    const treePage = await DiagnosticTreePage({
      params: Promise.resolve({ brand: "aeg", appliance: "washer", slug: "e20-drainage" }),
    });
    render(treePage);
    expect(screen.getByRole("link", { name: "AEG E20 guide" })).toHaveAttribute("href", "/error-codes/aeg/e20");
  });
});
