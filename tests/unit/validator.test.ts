import { describe, expect, it } from "vitest";
import { diagnosticTrees } from "@/data/trees";
import {
  validateAllTrees,
  validateRegistry,
  validateTree,
} from "@/lib/diagnostics/validator";
import type { DiagnosticTree } from "@/types/diagnostic";

const fixtureTree: DiagnosticTree = {
  id: "fixture-tree",
  slug: "fixture-tree",
  brand: "fixture",
  applianceType: "washer",
  symptomKeywords: ["fixture"],
  title: "Fixture tree",
  summary: "A small validation fixture.",
  compatibleModelPrefixes: [],
  difficulty: "easy",
  estimatedTimeMinutes: 5,
  safetyPrerequisites: ["Unplug the fixture"],
  lastCheckedAt: "2026-12-03",
  verificationStatus: "needs_review",
  sources: [
    {
      id: "fixture-source",
      title: "Fixture manual",
      publisher: "Fixture publisher",
      documentRef: "Fixture procedure",
      url: "https://fixture.example/manual",
      scope: "diagnostic_procedure",
      verificationStatus: "verified",
    },
  ],
  startNodeId: "gate",
  nodes: {
    gate: {
      id: "gate",
      type: "safety_gate",
      title: "Gate",
      warningSummary: "Isolate the fixture.",
      checklistItems: [{ id: "off", label: "Power off", required: true }],
      nextNodeId: "question",
    },
    question: {
      id: "question",
      type: "question",
      title: "Question",
      prompt: "Choose an outcome.",
      estimatedMinutes: 1,
      toolsRequired: [],
      howToCheck: ["Inspect the fixture after isolation."],
      options: [
        { label: "First outcome", nextNodeId: "resolution" },
        { label: "Second outcome", nextNodeId: "resolution" },
      ],
      sourceRefIds: ["fixture-source"],
    },
    resolution: {
      id: "resolution",
      type: "resolution_diy",
      title: "Resolution",
      certaintyLevel: "confirmed_fault",
      summary: "Fixture resolution.",
      steps: ["Retest the fixture."],
      toolsRequired: [],
      estimatedMinutes: 1,
      estimatedDiyCost: { USD: { min: 0, max: 10 }, GBP: { min: 0, max: 8 } },
      estimatedProCost: { USD: { min: 50, max: 100 }, GBP: { min: 40, max: 80 } },
      sourceRefIds: ["fixture-source"],
    },
  },
  faqs: [],
};

function cloneFixture(): DiagnosticTree {
  return structuredClone(fixtureTree);
}

describe("diagnostic tree graph validation", () => {
  it("accepts every seed tree and the registry", () => {
    const results = validateAllTrees(diagnosticTrees, { today: "2026-12-05" });
    expect(results).toHaveLength(23);
    for (const result of results) {
      expect(result.issues, `${result.treeId}: ${JSON.stringify(result.issues)}`).toEqual([]);
      expect(result.ok).toBe(true);
    }
    expect(validateRegistry(diagnosticTrees)).toEqual([]);
  });

  it("requires named, dated human review before a tree can be marked verified", () => {
    const tree = cloneFixture();
    tree.verificationStatus = "verified";
    expect(validateTree(tree, { today: "2026-12-05" }).issues.map((issue) => issue.code)).toContain("missing_human_review");

    tree.humanReview = { reviewerName: "Test Technician", reviewedAt: "2026-12-03" };
    expect(validateTree(tree, { today: "2026-12-05" }).issues).toEqual([]);
  });

  it("rejects blank, malformed, or future human-review metadata", () => {
    const tree = cloneFixture();
    tree.humanReview = { reviewerName: "  ", reviewedAt: "2026-02-30" };
    expect(validateTree(tree, { today: "2026-12-05" }).issues.map((issue) => issue.code)).toContain("invalid_human_review");

    tree.humanReview = { reviewerName: "Test Technician", reviewedAt: "2026-12-06" };
    expect(validateTree(tree, { today: "2026-12-05" }).issues.map((issue) => issue.code)).toContain("invalid_human_review");
  });

  it("reports broken links", () => {
    const tree = cloneFixture();
    const question = tree.nodes.question;
    if (question.type !== "question") throw new Error("fixture type");
    question.options[0].nextNodeId = "missing-node";
    expect(validateTree(tree, { today: "2026-12-03" }).issues.map((issue) => issue.code)).toContain("broken_link");
  });

  it("reports unreachable orphan nodes", () => {
    const tree = cloneFixture();
    const orphan = structuredClone(tree.nodes.resolution);
    orphan.id = "orphan";
    tree.nodes.orphan = orphan;
    expect(validateTree(tree, { today: "2026-12-03" }).issues.map((issue) => issue.code)).toContain("orphan_node");
  });

  it("reports cycles instead of looping forever", () => {
    const tree = cloneFixture();
    const question = tree.nodes.question;
    if (question.type !== "question") throw new Error("fixture type");
    question.options[0].nextNodeId = "question";
    expect(validateTree(tree, { today: "2026-12-03" }).issues.map((issue) => issue.code)).toContain("cycle");
  });

  it("requires an acknowledged gate before physical steps", () => {
    const tree = cloneFixture();
    tree.startNodeId = "question";
    const issues = validateTree(tree, { today: "2026-12-03" }).issues;
    expect(issues.map((issue) => issue.code)).toContain("missing_safety_gate");
  });

  it("allows explicit external-operation opt-outs without weakening the default", () => {
    const tree = cloneFixture();
    delete tree.nodes.gate;
    tree.startNodeId = "question";
    const question = tree.nodes.question;
    const resolution = tree.nodes.resolution;
    if (question.type !== "question" || resolution.type !== "resolution_diy") throw new Error("fixture type");
    question.requiresSafetyGate = false;
    resolution.requiresSafetyGate = false;
    const issues = validateTree(tree, { today: "2026-12-03" }).issues;
    expect(issues.map((issue) => issue.code)).not.toContain("missing_safety_gate");
  });

  it("rejects missing source references, invalid URLs, and malformed check dates", () => {
    const tree = cloneFixture();
    const question = tree.nodes.question;
    if (question.type !== "question") throw new Error("fixture type");
    question.sourceRefIds = ["not-a-source"];
    tree.lastCheckedAt = "2026-02-30";
    tree.sources[0].url = "not a URL";
    const codes = validateTree(tree, { today: "2026-12-03" }).issues.map((issue) => issue.code);
    expect(codes).toContain("missing_source");
    expect(codes).toContain("invalid_last_checked_date");
    expect(codes).toContain("invalid_source_url");
  });

  it("rejects duplicate canonical registry entries", () => {
    const duplicate = cloneFixture();
    const issues = validateRegistry([fixtureTree, duplicate]);
    expect(issues.map((issue) => issue.code)).toEqual(expect.arrayContaining(["duplicate_tree_id", "duplicate_tree_url"]));
  });
});
