import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DiagnosticEngine } from "@/components/diagnostic/DiagnosticEngine";
import { diagnosticTrees } from "@/data/trees";
import type { DiagnosticTree } from "@/types/diagnostic";

function collectTerminalPaths(tree: DiagnosticTree): string[][] {
  const paths: string[][] = [];
  function visit(nodeId: string, path: string[]): void {
    if (path.includes(nodeId)) throw new Error(`Cycle in test fixture: ${nodeId}`);
    const node = tree.nodes[nodeId];
    if (!node) throw new Error(`Missing node in test fixture: ${nodeId}`);
    const nextPath = [...path, nodeId];
    if (node.type === "resolution_diy" || node.type === "resolution_pro") {
      paths.push(nextPath);
      return;
    }
    const nextIds = node.type === "safety_gate"
      ? [node.nextNodeId]
      : node.options.map((option) => option.nextNodeId);
    for (const nextId of nextIds) visit(nextId, nextPath);
  }
  visit(tree.startNodeId, []);
  return paths;
}

async function completePath(tree: DiagnosticTree, path: string[], user: ReturnType<typeof userEvent.setup>): Promise<void> {
  for (let index = 0; index < path.length - 1; index += 1) {
    const node = tree.nodes[path[index]];
    const nextNodeId = path[index + 1];
    if (node.type === "safety_gate") {
      for (const item of node.checklistItems.filter((check) => check.required)) {
        await user.click(screen.getByRole("checkbox", { name: item.label }));
      }
      await user.click(screen.getByRole("button", { name: "Continue — safety checks complete" }));
    } else if (node.type === "question") {
      const option = node.options.find((candidate) => candidate.nextNodeId === nextNodeId);
      if (!option) throw new Error(`No option from ${node.id} to ${nextNodeId}`);
      await user.click(screen.getByRole("button", { name: option.label }));
    }
  }
  const terminal = tree.nodes[path[path.length - 1]];
  expect(screen.getByRole("heading", { name: terminal.title })).toBeInTheDocument();
}

describe("DiagnosticEngine branching", () => {
  for (const tree of diagnosticTrees) {
    it(`reaches every terminal through every branch of ${tree.id}`, async () => {
      const paths = collectTerminalPaths(tree);
      expect(paths.length).toBeGreaterThan(0);
      const user = userEvent.setup();
      for (const path of paths) {
        const view = render(<DiagnosticEngine tree={tree} />);
        await completePath(tree, path, user);
        view.unmount();
      }
    }, 60000);
  }

  it("backtracks through breadcrumbs and resets a completed diagnostic", async () => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === "lg-washer-ue");
    if (!tree) throw new Error("LG tree missing");
    const user = userEvent.setup();
    render(<DiagnosticEngine tree={tree} />);

    const firstNode = tree.nodes[tree.startNodeId];
    if (firstNode.type !== "question") throw new Error("unexpected start");
    await user.click(screen.getByRole("button", { name: firstNode.options[0].label }));
    expect(screen.getByRole("heading", { name: "Rebalance heavy or single items before washing" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(screen.getByRole("heading", { name: firstNode.title })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: firstNode.options[0].label }));
    await user.click(screen.getByRole("button", { name: "Start this diagnostic again" }));
    expect(screen.getByRole("heading", { name: firstNode.title })).toBeInTheDocument();
  });

  it("announces step changes to assistive technology", async () => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === "lg-washer-ue");
    if (!tree) throw new Error("LG tree missing");
    const user = userEvent.setup();
    render(<DiagnosticEngine tree={tree} />);
    const firstNode = tree.nodes[tree.startNodeId];
    if (firstNode.type !== "question") throw new Error("unexpected start");
    await user.click(screen.getByRole("button", { name: firstNode.options[0].label }));
    expect(screen.getByRole("status")).toHaveTextContent("Rebalance heavy or single items before washing");
  });
});
