import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { diagnosticTrees } from "@/data/trees";
import { clearResumeProgress, FLOWY_RESUME_EVENT, FLOWY_RESUME_STORAGE_KEY, readResumeProgress, readResumeProgressForTree, readValidatedResumeProgress, saveResumeProgress } from "@/lib/mascot/resume-tracker";
import type { DiagnosticTree } from "@/types/diagnostic";

function getDiagnosticFixture(): DiagnosticTree {
  const candidate = diagnosticTrees.find((item) => item.id === "lg-washer-ue");
  if (!candidate) throw new Error("LG diagnostic fixture is required");
  return candidate;
}

const tree = getDiagnosticFixture();

function firstQuestionProgress(target: DiagnosticTree = tree) {
  const start = target.nodes[target.startNodeId];
  if (start.type !== "question") throw new Error("Expected the test tree to start with a question");
  const option = start.options.find((candidate) => {
    const nextNode = target.nodes[candidate.nextNodeId];
    return nextNode?.type === "question" || nextNode?.type === "safety_gate";
  });
  if (!option) throw new Error("Expected an unfinished branch in the test tree");
  return {
    history: [start.id, option.nextNodeId],
    answers: [{ nodeId: start.id, title: start.title, prompt: start.prompt, answer: option.label }],
    safetyChecks: [],
  };
}

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("Flowy versioned diagnosis resume tracker", () => {
  it("round-trips a valid unfinished branch and publishes a same-tab update event", () => {
    const progress = firstQuestionProgress();
    const onChange = vi.fn();
    window.addEventListener(FLOWY_RESUME_EVENT, onChange);
    expect(saveResumeProgress(tree, progress.history, progress.answers, progress.safetyChecks)).toBe(true);

    const stored = readResumeProgress();
    expect(stored).toMatchObject({ version: 1, treeId: tree.id, history: progress.history });
    expect(readResumeProgressForTree(tree)).toMatchObject({ answers: progress.answers, safetyChecks: [] });
    expect(onChange).toHaveBeenCalledOnce();
    window.removeEventListener(FLOWY_RESUME_EVENT, onChange);
  });

  it("rejects a path that is not an edge in the registered diagnostic graph", () => {
    const progress = firstQuestionProgress();
    expect(saveResumeProgress(tree, [tree.startNodeId, "invented-node"], progress.answers, [])).toBe(false);
    expect(window.localStorage.getItem(FLOWY_RESUME_STORAGE_KEY)).toBeNull();
  });

  it("does not advertise a syntactically valid but graph-invalid saved route", () => {
    const progress = firstQuestionProgress();
    expect(saveResumeProgress(tree, progress.history, progress.answers, progress.safetyChecks)).toBe(true);
    const stored = JSON.parse(window.localStorage.getItem(FLOWY_RESUME_STORAGE_KEY) ?? "null") as Record<string, unknown>;
    stored.history = [tree.startNodeId, "invented-node"];
    window.localStorage.setItem(FLOWY_RESUME_STORAGE_KEY, JSON.stringify(stored));

    expect(readResumeProgress()).not.toBeNull();
    expect(readValidatedResumeProgress()).toBeNull();
  });

  it("requires recorded safety-gate checks and rejects completed terminal paths", () => {
    const safetyTree = {
      id: "resume-safety-fixture",
      startNodeId: "gate",
      nodes: {
        gate: {
          id: "gate",
          type: "safety_gate",
          title: "Disconnect power",
          warningSummary: "Stay safe.",
          checklistItems: [{ id: "unplug", label: "Unplug the appliance", required: true }],
          nextNodeId: "question",
        },
        question: {
          id: "question",
          type: "question",
          title: "Visible check",
          prompt: "What do you notice?",
          options: [{ id: "yes", label: "It is clear", nextNodeId: "done" }],
        },
        done: { id: "done", type: "resolution_diy", title: "Finished" },
      },
    } as unknown as DiagnosticTree;
    const checked = [{ gateId: "gate", title: "Disconnect power", checkedItems: ["Unplug the appliance"] }];

    expect(saveResumeProgress(safetyTree, ["gate", "question"], [], checked)).toBe(true);
    expect(readResumeProgressForTree(safetyTree)?.safetyChecks).toEqual(checked);
    clearResumeProgress(safetyTree.id);
    expect(saveResumeProgress(safetyTree, ["gate", "question"], [], [{ ...checked[0], checkedItems: [] }])).toBe(false);

    const answer = [{ nodeId: "question", title: "Visible check", prompt: "What do you notice?", answer: "It is clear" }];
    expect(saveResumeProgress(safetyTree, ["gate", "question", "done"], answer, checked)).toBe(false);
  });

  it("rejects answers that disagree with the recorded branch and ignores corrupt or future-version data", () => {
    const progress = firstQuestionProgress();
    expect(saveResumeProgress(tree, progress.history, [{ ...progress.answers[0], answer: "not an option" }], [])).toBe(false);
    window.localStorage.setItem(FLOWY_RESUME_STORAGE_KEY, "{");
    expect(readResumeProgress()).toBeNull();
    window.localStorage.setItem(FLOWY_RESUME_STORAGE_KEY, JSON.stringify({ version: 99, treeId: tree.id }));
    expect(readResumeProgress()).toBeNull();
  });

  it("refuses to restore a valid record against the wrong tree and removes only the matching tree's progress", () => {
    const progress = firstQuestionProgress();
    expect(saveResumeProgress(tree, progress.history, progress.answers, [])).toBe(true);
    expect(readResumeProgressForTree(diagnosticTrees.find((candidate) => candidate.id !== tree.id)!)).toBeNull();
    clearResumeProgress("another-tree");
    expect(readResumeProgress()).not.toBeNull();
    clearResumeProgress(tree.id);
    expect(readResumeProgress()).toBeNull();
  });

  it("fails closed when browser storage is unavailable without throwing into the diagnostic flow", () => {
    const progress = firstQuestionProgress();
    const originalStorage = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        clear: () => undefined,
        getItem: () => { throw new Error("blocked"); },
        setItem: () => { throw new Error("blocked"); },
        removeItem: () => { throw new Error("blocked"); },
      },
    });
    try {
      expect(() => saveResumeProgress(tree, progress.history, progress.answers, [])).not.toThrow();
      expect(saveResumeProgress(tree, progress.history, progress.answers, [])).toBe(false);
      expect(readResumeProgress()).toBeNull();
      expect(() => clearResumeProgress(tree.id)).not.toThrow();
    } finally {
      if (originalStorage) Object.defineProperty(window, "localStorage", originalStorage);
      else Reflect.deleteProperty(window, "localStorage");
    }
  });
});
