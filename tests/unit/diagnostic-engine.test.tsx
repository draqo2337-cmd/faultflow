import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DiagnosticEngine } from "@/components/diagnostic/DiagnosticEngine";
import { diagnosticTrees } from "@/data/trees";
import type { DiagnosticTree } from "@/types/diagnostic";
import { FLOWY_RESUME_STORAGE_KEY } from "@/lib/mascot/resume-tracker";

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

  it("mirrors the diagnostic breadcrumb chevron in RTL", async () => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === "lg-washer-ue");
    if (!tree) throw new Error("LG tree missing");
    const user = userEvent.setup();
    const { container } = render(<div dir="rtl"><DiagnosticEngine tree={tree} /></div>);
    const firstNode = tree.nodes[tree.startNodeId];
    if (firstNode.type !== "question") throw new Error("unexpected start");

    await user.click(screen.getByRole("button", { name: firstNode.options[0].label }));
    expect(container.querySelector("nav ol svg")).toHaveClass("rtl:rotate-180");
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

  it("exposes step progress and a one-step Back control with thumb-friendly answer targets", async () => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === "lg-washer-ue");
    if (!tree) throw new Error("LG tree missing");
    const user = userEvent.setup();
    render(<DiagnosticEngine tree={tree} />);

    const progress = screen.getByRole("progressbar", { name: "Diagnostic progress" });
    const progressFill = progress.querySelector<HTMLElement>("[aria-hidden='true']");
    expect(progressFill).not.toBeNull();
    const initialScale = Number(progressFill?.style.transform.match(/scaleX\(([\d.]+)\)/)?.[1]);
    expect(initialScale).toBeGreaterThan(0);
    expect(progress).toHaveAttribute("aria-valuemin", "1");
    expect(progress).toHaveAttribute("aria-valuenow", "1");
    expect(progress).toHaveAttribute("aria-valuetext", expect.stringMatching(/^Step 1 of about /));

    const firstNode = tree.nodes[tree.startNodeId];
    if (firstNode.type !== "question") throw new Error("unexpected start");
    const firstAnswer = screen.getByRole("button", { name: firstNode.options[0].label });
    expect(firstAnswer).toHaveClass("min-h-[56px]");
    await user.click(firstAnswer);
    const nextScale = Number(progressFill?.style.transform.match(/scaleX\(([\d.]+)\)/)?.[1]);
    expect(nextScale).toBeGreaterThan(initialScale);
    expect(progress).toHaveAttribute("aria-valuenow", "2");
    expect(progress).toHaveAttribute("aria-valuetext", expect.stringMatching(/^Step 2 of about /));

    const back = screen.getByRole("button", { name: "Back" });
    expect(back).toHaveClass("min-h-11");
    await user.click(back);
    expect(progress).toHaveAttribute("aria-valuenow", "1");
    expect(screen.getByRole("heading", { name: firstNode.title })).toBeInTheDocument();
  });

  it("saves an unfinished branch and restores it only from an explicit resume link", async () => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === "lg-washer-ue");
    if (!tree) throw new Error("LG tree missing");
    const firstNode = tree.nodes[tree.startNodeId];
    if (firstNode.type !== "question") throw new Error("unexpected start");
    const option = firstNode.options.find((candidate) => tree.nodes[candidate.nextNodeId]?.type === "question");
    if (!option) throw new Error("expected an unfinished question branch");
    const resumedNode = tree.nodes[option.nextNodeId];
    if (!resumedNode) throw new Error("expected a registered next node");
    const user = userEvent.setup();
    const view = render(<DiagnosticEngine tree={tree} />);
    await user.click(screen.getByRole("button", { name: option.label }));
    await waitFor(() => expect(window.localStorage.getItem(FLOWY_RESUME_STORAGE_KEY)).not.toBeNull());
    view.unmount();

    const originalUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState({}, "", "/?resume=1");
    try {
      render(<DiagnosticEngine tree={tree} />);
      await waitFor(() => expect(screen.getByRole("progressbar", { name: "Diagnostic progress" })).toHaveAttribute("aria-valuenow", "2"));
      expect(screen.getByRole("status")).toHaveTextContent(/Resumed diagnosis at/);
      expect(screen.getByRole("heading", { name: resumedNode.title })).toBeInTheDocument();
    } finally {
      window.history.replaceState({}, "", originalUrl || "/");
    }
  });

  it("copies a technician brief with the selected answer, safety check, suspected fault, and parts/tools", async () => {
    const selected = diagnosticTrees
      .flatMap((candidate) => collectTerminalPaths(candidate).map((path) => ({ tree: candidate, path })))
      .find(({ tree, path }) => path.some((id) => tree.nodes[id]?.type === "safety_gate")
        && path.some((id) => tree.nodes[id]?.type === "question"));
    if (!selected) throw new Error("No diagnostic path with a safety gate and question was found");

    const { tree, path } = selected;
    const questionIndex = path.findIndex((id) => tree.nodes[id]?.type === "question");
    const question = tree.nodes[path[questionIndex]];
    const chosenAnswer = path[questionIndex + 1];
    if (question.type !== "question") throw new Error("unexpected question node");
    const chosenOption = question.options.find((option) => option.nextNodeId === chosenAnswer);
    if (!chosenOption) throw new Error("path has no matching answer option");
    const gateId = path.find((id) => tree.nodes[id]?.type === "safety_gate");
    if (!gateId) throw new Error("path has no safety gate");
    const gate = tree.nodes[gateId];
    if (gate.type !== "safety_gate") throw new Error("unexpected safety gate node");
    const firstRequiredCheck = gate.checklistItems.find((item) => item.required);
    if (!firstRequiredCheck) throw new Error("safety gate has no required check");

    const writeText = vi.fn(async (text: string) => {
      void text;
    });
    const browserNavigator = new Proxy(window.navigator, {
      get(target, property) {
        if (property === "clipboard") return { writeText };
        return Reflect.get(target, property, target);
      },
    });
    vi.stubGlobal("navigator", browserNavigator);
    const user = userEvent.setup();
    render(<DiagnosticEngine tree={tree} />);
    await completePath(tree, path, user);

    expect(screen.getByRole("heading", { name: "Parts & Tools Needed" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy Technician Brief" }));

    expect(writeText).toHaveBeenCalledOnce();
    const brief = writeText.mock.calls[0][0];
    expect(brief).toContain(`- ${question.title} — ${question.prompt}: ${chosenOption.label}`);
    expect(brief).toContain(`- ${gate.title}: ${firstRequiredCheck.label}`);
    expect(brief).toContain(`Suspected fault or outcome: ${tree.nodes[path[path.length - 1]].title}`);
    expect(brief).toContain("Parts & tools needed:");
    expect(screen.getByText("Technician brief copied to your clipboard.")).toHaveAttribute("role", "status");
  });
});
