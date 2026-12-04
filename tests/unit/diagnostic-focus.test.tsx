import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DiagnosticEngine } from "@/components/diagnostic/DiagnosticEngine";
import { lgWasherUe } from "@/data/trees/lg-washer-ue";

describe("DiagnosticEngine accessibility", () => {
  it("moves focus to the new step heading", async () => {
    const user = userEvent.setup();
    render(<DiagnosticEngine tree={lgWasherUe} />);

    const start = lgWasherUe.nodes[lgWasherUe.startNodeId];
    if (start.type !== "question") throw new Error("unexpected start node");
    await user.click(screen.getByRole("button", { name: start.options[0].label }));

    expect(screen.getByRole("heading", { name: "Rebalance heavy or single items before washing" })).toHaveFocus();
  });

  it("shows a visible step counter and a start-over control after the first step", async () => {
    const user = userEvent.setup();
    render(<DiagnosticEngine tree={lgWasherUe} />);
    expect(screen.getByText(/Step 1 of about/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Start over" })).not.toBeInTheDocument();

    const start = lgWasherUe.nodes[lgWasherUe.startNodeId];
    if (start.type !== "question") throw new Error("unexpected start node");
    await user.click(screen.getByRole("button", { name: start.options[0].label }));
    expect(screen.getByText(/Step 2 of about/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(screen.getByText(/Step 1 of about/)).toBeInTheDocument();
  });
});
