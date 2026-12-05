import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DiagnosticEngine } from "@/components/diagnostic/DiagnosticEngine";
import { boschWasherE18 } from "@/data/trees/bosch-washer-e18";
import { whirlpoolDishwasherNotDraining } from "@/data/trees/whirlpool-dishwasher-not-draining";
import { diagnosticTrees } from "@/data/trees";
import { MarketProvider, MARKET_STORAGE_KEY } from "@/lib/market/market-context";

describe("safety-gate enforcement", () => {
  it("blocks advancement until every required acknowledgement is checked", async () => {
    const user = userEvent.setup();
    render(<DiagnosticEngine tree={boschWasherE18} />);
    const gate = boschWasherE18.nodes[boschWasherE18.startNodeId];
    if (gate.type !== "safety_gate") throw new Error("unexpected start");
    const continueButton = screen.getByRole("button", { name: "Continue — safety checks complete" });
    expect(continueButton).toBeDisabled();

    await user.click(continueButton);
    expect(screen.getByRole("heading", { name: gate.title })).toBeInTheDocument();

    const requiredItems = gate.checklistItems.filter((item) => item.required);
    for (const item of requiredItems.slice(0, -1)) {
      await user.click(screen.getByRole("checkbox", { name: item.label }));
      expect(continueButton).toBeDisabled();
    }
    const lastItem = requiredItems[requiredItems.length - 1];
    await user.click(screen.getByRole("checkbox", { name: lastItem.label }));
    expect(continueButton).toBeEnabled();

    await user.click(continueButton);
    expect(screen.getByRole("heading", { name: "Check the drain hose behind the machine" })).toBeInTheDocument();
  });

  it("re-checks the handler guard when an item is unchecked again", async () => {
    const user = userEvent.setup();
    render(<DiagnosticEngine tree={boschWasherE18} />);
    const gate = boschWasherE18.nodes[boschWasherE18.startNodeId];
    if (gate.type !== "safety_gate") throw new Error("unexpected start");
    const first = gate.checklistItems.find((item) => item.required);
    if (!first) throw new Error("fixture has no required item");
    for (const item of gate.checklistItems.filter((check) => check.required)) {
      await user.click(screen.getByRole("checkbox", { name: item.label }));
    }
    await user.click(screen.getByRole("checkbox", { name: first.label }));
    expect(screen.getByRole("button", { name: "Continue — safety checks complete" })).toBeDisabled();
  });

  it("routes a hazardous blinking-code-only path directly to a pro stop", async () => {
    const user = userEvent.setup();
    render(<DiagnosticEngine tree={whirlpoolDishwasherNotDraining} />);
    await user.click(screen.getByRole("button", { name: "No standing water — only a blinking Clean light" }));
    expect(screen.getByRole("heading", { name: /Blinking Clean light without standing water/ })).toBeInTheDocument();
    expect(screen.getByText("Why DIY stops here")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Repair / retest steps" })).not.toBeInTheDocument();
  });

  it("shows UK-specific voltage and qualified-electrician wording at a safety gate", async () => {
    window.localStorage.setItem(MARKET_STORAGE_KEY, "UK");
    render(<MarketProvider><DiagnosticEngine tree={boschWasherE18} /></MarketProvider>);

    expect(await screen.findByLabelText("Regional electrical safety guidance")).toHaveTextContent(/230 V/);
    expect(screen.getByLabelText("Regional electrical safety guidance")).toHaveTextContent(/qualified electrician/);
  });

  it("has no DIY instructions on any professional terminal node", () => {
    for (const tree of diagnosticTrees) {
      for (const node of Object.values(tree.nodes)) {
        if (node.type === "resolution_pro") {
          expect(node.hazardReason.length).toBeGreaterThan(0);
          expect(node.whatToTellTechnician.length).toBeGreaterThan(0);
          expect("steps" in node).toBe(false);
        }
      }
    }
  });
});
