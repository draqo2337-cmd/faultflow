import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DiagnosticEngine } from "@/components/diagnostic/DiagnosticEngine";
import { diagnosticTrees } from "@/data/trees";
import { buildProHandoffLinks } from "@/lib/diagnostics/pro-handoff";
import type { DiagnosticTree } from "@/types/diagnostic";

function collectTerminalPaths(tree: DiagnosticTree): string[][] {
  const paths: string[][] = [];
  function visit(nodeId: string, path: string[]): void {
    const node = tree.nodes[nodeId];
    if (!node || path.includes(nodeId)) return;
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

async function completePath(tree: DiagnosticTree, path: string[]): Promise<void> {
  const user = userEvent.setup();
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
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.pushState({}, "", "/");
});

describe("Phase 4 Pro Handoff", () => {
  it("includes explicit brand/model context, the three requested booking questions, and safe prefilled links", async () => {
    const tree = diagnosticTrees.find((candidate) => candidate.applianceType === "microwave");
    if (!tree) throw new Error("Microwave diagnostic tree missing");
    const path = collectTerminalPaths(tree).find((candidatePath) => {
      const terminal = tree.nodes[candidatePath.at(-1) ?? ""];
      return terminal?.type === "resolution_pro" && /high.voltage|capacitor|magnetron/i.test(terminal.hazardReason);
    });
    if (!path) throw new Error("Microwave high-voltage Pro Hard-Stop path missing");
    const terminal = tree.nodes[path.at(-1) ?? ""];
    if (terminal?.type !== "resolution_pro") throw new Error("Expected a Pro terminal");

    let copiedBrief = "";
    const writeText = vi.fn(async (text: string) => { copiedBrief = text; });
    vi.stubGlobal("navigator", new Proxy(window.navigator, {
      get(target, property) {
        if (property === "clipboard") return { writeText };
        return Reflect.get(target, property, target);
      },
    }));

    render(<DiagnosticEngine tree={tree} />);
    await completePath(tree, path);

    expect(screen.getByRole("heading", { name: "Pro Handoff" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Why a Pro is Needed" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(terminal.hazardReason);
    const questions = screen.getByRole("region", { name: "3 Questions to Ask Before Booking" });
    expect(within(questions).getAllByRole("listitem")).toHaveLength(3);
    expect(questions).toHaveTextContent(/diagnostic or call-out fee/i);
    expect(questions).toHaveTextContent(/OEM or aftermarket/i);
    expect(questions).toHaveTextContent(/flat-rate or hourly/i);

    const quoteLink = screen.getByRole("link", { name: /Check Fair Price/ });
    const warrantyLink = screen.getByRole("link", { name: /Check Legal Warranty Rights/ });
    const calculatorLink = screen.getByRole("link", { name: /Fix vs\. Replace/ });
    const quote = new URL(quoteLink.getAttribute("href") ?? "", "https://faultflow.test");
    const warranty = new URL(warrantyLink.getAttribute("href") ?? "", "https://faultflow.test");
    const calculator = new URL(calculatorLink.getAttribute("href") ?? "", "https://faultflow.test");

    expect(quote.pathname).toBe("/tools/quote-check");
    expect(quote.searchParams.get("appliance")).toBe("microwave");
    expect(quote.searchParams.get("brand")).toBe(tree.brand);
    expect(quote.searchParams.get("code")).toBe(tree.errorCode ?? tree.title);
    expect(["USD", "GBP", "EUR"]).toContain(quote.searchParams.get("currency"));
    expect(quote.searchParams.has("fault")).toBe(false);
    expect(quote.searchParams.has("repair")).toBe(false);
    expect(warranty.pathname).toBe("/tools/warranty-rights");
    expect(["US", "UK", "EU"]).toContain(warranty.searchParams.get("region"));
    expect(warranty.searchParams.get("brand")).toBe(tree.brand);
    expect(warranty.searchParams.get("appliance")).toBe("microwave");
    expect(warranty.searchParams.get("issue")).toContain(tree.title);
    expect(warranty.searchParams.has("purchaseDate")).toBe(false);
    expect(calculator.pathname).toBe("/fix-or-replace");
    expect(calculator.searchParams.get("brand")).toBe(tree.brand);
    expect(calculator.searchParams.get("appliance")).toBe("microwave");
    expect(calculator.searchParams.get("code")).toBe(tree.errorCode ?? tree.title);
    expect(["USD", "GBP", "EUR"]).toContain(calculator.searchParams.get("currency"));
    expect(calculator.searchParams.get("handoff")).toBe("diagnostic");
    expect(calculator.searchParams.has("repair")).toBe(false);
    expect(calculator.searchParams.has("replace")).toBe(false);

    await userEvent.setup().click(screen.getByRole("button", { name: "Copy Technician Brief" }));
    expect(writeText).toHaveBeenCalledOnce();
    const brief = copiedBrief;
    expect(brief).toContain(`Brand: ${tree.brand}`);
    expect(brief).toContain("Model / serial: Not collected in this diagnostic.");
    expect(brief).toContain(`Diagnostic code / symptom: ${tree.errorCode ?? tree.title}`);
    expect(brief).toContain(`Suspected fault or outcome: ${terminal.title}`);
  });

  it("creates direct links with valid, regional context without fabricated amounts or warranty dates", () => {
    const tree = diagnosticTrees.find((candidate) => candidate.brand === "miele" && candidate.applianceType === "washer");
    if (!tree) throw new Error("Miele washer diagnostic tree missing");
    const links = buildProHandoffLinks(tree, "EU");
    const quote = new URL(links.quoteCheck, "https://faultflow.test");
    const warranty = new URL(links.warrantyRights, "https://faultflow.test");
    const fix = new URL(links.fixOrReplace, "https://faultflow.test");
    expect(quote.searchParams.get("appliance")).toBe("washing-machine");
    expect(quote.searchParams.get("brand")).toBe(tree.brand);
    expect(quote.searchParams.get("currency")).toBe("EUR");
    expect(warranty.searchParams.get("region")).toBe("EU");
    expect(warranty.searchParams.get("appliance")).toBe("washing-machine");
    expect(fix.searchParams.get("brand")).toBe(tree.brand);
    expect(fix.searchParams.get("appliance")).toBe("washing-machine");
    expect(fix.searchParams.get("currency")).toBe("EUR");
    expect(fix.searchParams.get("handoff")).toBe("diagnostic");
    expect(quote.searchParams.has("repair")).toBe(false);
    expect(warranty.searchParams.has("purchaseDate")).toBe(false);
    expect(fix.searchParams.has("replace")).toBe(false);
  });
});
