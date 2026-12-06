import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DiagnosticEngine } from "@/components/diagnostic/DiagnosticEngine";
import { VoteFeedbackWidget } from "@/components/diagnostic/VoteFeedbackWidget";
import { QuoteCheckTool } from "@/components/tools/QuoteCheckTool";
import { diagnosticTrees } from "@/data/trees";
import type { DiagnosticTree } from "@/types/diagnostic";

const flowy = vi.hoisted(() => ({
  triggerCelebration: vi.fn(),
  triggerSafetyMode: vi.fn(),
  triggerQuoteReaction: vi.fn(),
}));

vi.mock("@/components/mascot/FlowyProvider", () => ({
  useFlowyOptional: () => flowy,
}));

beforeEach(() => vi.clearAllMocks());

function pathToSafetyGate(tree: DiagnosticTree): string[] | null {
  function visit(nodeId: string, path: string[], seen: Set<string>): string[] | null {
    if (seen.has(nodeId)) return null;
    const node = tree.nodes[nodeId];
    if (!node) return null;
    const nextPath = [...path, nodeId];
    if (node.type === "safety_gate") return nextPath;
    if (node.type === "resolution_diy" || node.type === "resolution_pro") return null;
    const nextIds = node.options.map((option) => option.nextNodeId);
    for (const nextId of nextIds) {
      const match = visit(nextId, nextPath, new Set([...seen, nodeId]));
      if (match) return match;
    }
    return null;
  }
  return visit(tree.startNodeId, [], new Set());
}

async function chooseDrainBenchmark(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText("Appliance"), "washing-machine");
  await user.selectOptions(screen.getByLabelText("Suspected fault category"), "drain-pump");
}

describe("Flowy live reactions", () => {
  it("enters focused goggles mode at safety gates, clears on continue/back/reset, and clears on unmount", async () => {
    const found = diagnosticTrees.map((tree) => ({ tree, path: pathToSafetyGate(tree) }))
      .find((item) => item.path && item.path.length > 1);
    if (!found?.path) throw new Error("No safety-gate path was found");
    const { tree, path } = found;
    const user = userEvent.setup();
    const view = render(<DiagnosticEngine tree={tree} />);

    for (let index = 0; index < path.length - 1; index += 1) {
      const node = tree.nodes[path[index]];
      const nextId = path[index + 1];
      if (node.type !== "question") throw new Error("unexpected node before first safety gate");
      const option = node.options.find((candidate) => candidate.nextNodeId === nextId);
      if (!option) throw new Error("missing question edge");
      await user.click(screen.getByRole("button", { name: option.label }));
    }

    expect(flowy.triggerSafetyMode).toHaveBeenLastCalledWith(true);
    const gate = tree.nodes[path[path.length - 1]];
    if (gate.type !== "safety_gate") throw new Error("expected safety gate");
    for (const item of gate.checklistItems.filter((check) => check.required)) {
      await user.click(screen.getByRole("checkbox", { name: item.label }));
    }
    await user.click(screen.getByRole("button", { name: "Continue — safety checks complete" }));
    expect(flowy.triggerSafetyMode).toHaveBeenLastCalledWith(false);
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(flowy.triggerSafetyMode).toHaveBeenLastCalledWith(true);
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(flowy.triggerSafetyMode).toHaveBeenLastCalledWith(false);

    view.unmount();
    expect(flowy.triggerSafetyMode).toHaveBeenLastCalledWith(false);
  });

  it("celebrates only after the accepted positive vote; a negative outcome does not celebrate", async () => {
    const user = userEvent.setup();
    const view = render(<VoteFeedbackWidget treeId="bosch-washer-e18" nodeId="r-filter-cleaned" />);
    await screen.findByRole("button", { name: "Yes, fixed it" });
    await user.click(screen.getByRole("button", { name: "Yes, fixed it" }));
    await waitFor(() => expect(screen.getByText(/Thank you/i)).toBeInTheDocument());
    expect(flowy.triggerCelebration).toHaveBeenCalledOnce();

    flowy.triggerCelebration.mockClear();
    view.unmount();
    render(<VoteFeedbackWidget treeId="bosch-washer-e18" nodeId="r-filter-cleaned" />);
    await screen.findByRole("button", { name: "No, still broken" });
    await user.click(screen.getByRole("button", { name: "No, still broken" }));
    await waitFor(() => expect(screen.getByText(/Thank you/i)).toBeInTheDocument());
    expect(flowy.triggerCelebration).not.toHaveBeenCalled();
  });

  it("maps quote verdict transitions, ignores same-verdict edits, and uses detective mode for a red flag", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await chooseDrainBenchmark(user);
    const quote = screen.getByLabelText(/Technician's quote total/);
    await user.type(quote, "300");
    expect(screen.getByText("Fair Price")).toBeInTheDocument();
    await waitFor(() => expect(flowy.triggerQuoteReaction).toHaveBeenLastCalledWith("fair"));
    expect(flowy.triggerQuoteReaction).toHaveBeenLastCalledWith("fair");
    expect(flowy.triggerQuoteReaction).toHaveBeenCalledOnce();

    await user.clear(quote);
    await user.type(quote, "299");
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(flowy.triggerQuoteReaction).toHaveBeenCalledOnce();

    await user.clear(quote);
    await user.type(quote, "5000");
    expect(screen.getByText(/Red Flag — Get a 2nd Opinion/)).toBeInTheDocument();
    await waitFor(() => expect(flowy.triggerQuoteReaction).toHaveBeenLastCalledWith("red_flag"));
    expect(flowy.triggerQuoteReaction).toHaveBeenLastCalledWith("red_flag");
    expect(flowy.triggerQuoteReaction).toHaveBeenCalledTimes(2);
  });
});
