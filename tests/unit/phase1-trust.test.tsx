import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { diagnosticTrees } from "@/data/trees";
import { SiteMetricsSummary } from "@/components/layout/SiteMetricsSummary";
import { errorCodes } from "@/data/error-codes";
import { getSiteMetrics } from "@/lib/metrics";
import { hasVerifiedModelCompatibility } from "@/lib/diagnostics/provenance";

function treeById(id: string) {
  const tree = diagnosticTrees.find((entry) => entry.id === id);
  if (!tree) throw new Error(`Missing test tree ${id}`);
  return tree;
}

describe("Phase 1 trust and content integrity", () => {
  it("uses one exact metric set and renders the same values in the shared summary", () => {
    const metrics = getSiteMetrics();
    expect(metrics).toEqual({
      interactiveTrees: 30,
      errorCodeEntries: errorCodes.length,
      brandsListed: 30,
      categoriesCovered: 8,
      featuredExperiencePages: 3,
      linkedSources: 93,
    });
    expect(metrics.linkedSources).toBe(diagnosticTrees.reduce(
        (count, tree) => count + tree.sources.filter((source) => source.url.length > 0).length,
        0,
      ));

    render(<SiteMetricsSummary metrics={metrics} />);
    expect(screen.getByText("Interactive trees").nextElementSibling).toHaveTextContent("30");
    expect(screen.getByText("Error-code entries").nextElementSibling).toHaveTextContent(String(errorCodes.length));
    expect(screen.getByText("Brands listed").nextElementSibling).toHaveTextContent("30");
    expect(screen.getByText("Categories covered").nextElementSibling).toHaveTextContent("8");
    expect(screen.getByText("Linked source references").nextElementSibling).toHaveTextContent(String(metrics.linkedSources));
  });

  it("hides model compatibility unless a real entry is marked verified", () => {
    const lg = treeById("lg-washer-ue");
    const bosch = treeById("bosch-washer-e18");
    expect(hasVerifiedModelCompatibility(lg)).toBe(false);
    expect(hasVerifiedModelCompatibility(bosch)).toBe(false);

    const reviewed = structuredClone(lg);
    reviewed.compatibleModelPrefixes = [
      { prefix: "TEST", seriesName: "Test series", verificationStatus: "verified" },
    ];
    expect(hasVerifiedModelCompatibility(reviewed)).toBe(true);
  });

  it("gives all 30 trees varied, non-default difficulty and time estimates", () => {
    const durations = new Set(diagnosticTrees.map((tree) => tree.estimatedTimeMinutes));
    const difficulties = new Set(diagnosticTrees.map((tree) => tree.difficulty));
    expect(durations.size).toBeGreaterThan(3);
    expect(difficulties.size).toBeGreaterThan(1);
    expect(diagnosticTrees.every((tree) => Number.isInteger(tree.estimatedTimeMinutes) && tree.estimatedTimeMinutes > 0)).toBe(true);
    expect(diagnosticTrees.some((tree) => tree.estimatedTimeMinutes !== 15 || tree.difficulty !== "moderate")).toBe(true);
  });

  it("starts GE troubleshooting with safe external checks and reserves the no-gate path for those checks", () => {
    const ge = treeById("ge-dishwasher-not-starting-dead-control");
    expect(ge.startNodeId).toBe("q-first-check");
    expect(ge.nodes["sg-safety"]).toBeUndefined();
    const firstCheck = ge.nodes["q-first-check"];
    const safeResolution = ge.nodes["r-safe-check-resolved"];
    if (firstCheck.type !== "question" || safeResolution.type !== "resolution_diy") {
      throw new Error("Unexpected GE safe-first-check node type");
    }
    expect(firstCheck.requiresSafetyGate).toBe(false);
    expect(safeResolution.requiresSafetyGate).toBe(false);
    expect(firstCheck.howToCheck?.join(" ")).toMatch(/accessible breaker/i);
    expect(firstCheck.howToCheck?.join(" ")).toMatch(/wet, hot, or damaged plug/i);
  });

  it("routes unsupported LG suspension repair to a technician and keeps every citation linked", () => {
    const lg = treeById("lg-washer-ue");
    const redistribution = lg.nodes["q-load-redistribute"];
    if (redistribution.type !== "question") throw new Error("Unexpected LG first-check node type");
    expect(lg.startNodeId).toBe("q-load-redistribute");
    expect(redistribution.requiresSafetyGate).toBe(false);
    const suspensionCheck = lg.nodes["q-suspension-check"];
    const technician = lg.nodes["r-bearing-spider-pro"];
    if (suspensionCheck.type !== "question" || technician.type !== "resolution_pro") {
      throw new Error("Unexpected LG suspension node type");
    }
    expect(suspensionCheck.options.map((option) => option.nextNodeId)).toEqual([
      "r-bearing-spider-pro",
      "r-bearing-spider-pro",
    ]);
    expect(lg.nodes["r-shocks-replace"]).toBeUndefined();
    expect(lg.sources.every((source) => /^https?:\/\//.test(source.url))).toBe(true);
    expect(diagnosticTrees.flatMap((tree) => tree.sources).every((source) => /^https?:\/\//.test(source.url))).toBe(true);
  });
});
