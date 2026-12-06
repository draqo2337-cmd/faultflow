import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FlowyTriageInput } from "@/components/mascot/FlowyTriageInput";

describe("Flowy compact source-constrained triage input", () => {
  it("returns linked cited matches for a known manufacturer code without generating repair steps", async () => {
    const user = userEvent.setup();
    render(<FlowyTriageInput />);
    const input = screen.getByRole("textbox", { name: "Appliance code or symptom" });
    expect(input).toHaveAttribute("maxLength", "240");
    await user.type(input, "Bosch E18");
    await user.click(screen.getByRole("button", { name: "Find cited matches" }));

    expect(await screen.findByTestId("flowy-triage-results")).toBeInTheDocument();
    const guide = screen.getByRole("link", { name: /E18 — Drainage hose blocked or kinked/ });
    expect(guide).toHaveAttribute("href", "/error-codes/bosch/e18");
    const sources = screen.getAllByRole("link", { name: /Source:/ });
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.every((source) => source.getAttribute("href")?.startsWith("https://"))).toBe(true);
    expect(screen.queryByText(/replace the pump|open the appliance/i)).not.toBeInTheDocument();
  });

  it("shows only emergency guidance when a hazard query also matches a known code", async () => {
    const user = userEvent.setup();
    render(<FlowyTriageInput />);
    await user.type(screen.getByRole("textbox", { name: "Appliance code or symptom" }), "water near outlet Bosch washer E18");
    await user.click(screen.getByRole("button", { name: "Find cited matches" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/immediate hazard/i);
    expect(screen.getByRole("link", { name: /Open the emergency guide/ })).toHaveAttribute("href", "/emergency");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByText("Interactive diagnostic")).not.toBeInTheDocument();
    expect(screen.queryByText(/E18 — Drainage hose blocked or kinked/)).not.toBeInTheDocument();
  });

  it("honestly abstains when the query has no grounded match", async () => {
    const user = userEvent.setup();
    render(<FlowyTriageInput />);
    await user.type(screen.getByRole("textbox", { name: "Appliance code or symptom" }), "zorp appliance symptom");
    await user.click(screen.getByRole("button", { name: "Find cited matches" }));
    expect(await screen.findByText(/I couldn't find a sufficiently supported match/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Interactive diagnostic/ })).not.toBeInTheDocument();
  });
});
