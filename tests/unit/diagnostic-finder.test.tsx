import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DiagnosticFinder } from "@/components/search/DiagnosticFinder";
import DiagnoseIndexPage from "@/app/diagnose/page";
import { applianceCategories, brands } from "@/data/catalog";
import { searchIndex } from "@/data/search-index";

function statusText(): string {
  return screen.getByRole("status").textContent ?? "";
}

describe("DiagnosticFinder", () => {
  it("links to Where is my model number from the diagnostics landing page", () => {
    render(<DiagnoseIndexPage />);
    expect(screen.getByRole("link", { name: "Where is my model number?" })).toHaveAttribute("href", "/tools/model-finder");
  });

  it("lists every published tree by default", () => {
    render(<DiagnosticFinder trees={searchIndex} />);
    expect(statusText()).toMatch(/30 of 30/);
    expect(screen.getByRole("heading", { name: /Bosch Washer E18/i })).toBeInTheDocument();
    expect(screen.queryByText(/Pending review|Pending technical review/i)).not.toBeInTheDocument();
    expect(screen.getByText("Partially source-checked · 2/4")).toBeInTheDocument();
    expect(screen.getAllByText(/Source checks complete|Partially source-checked|Source checks needed|Field-Verified/).length).toBeGreaterThan(0);
  });

  it("explains short symptom queries and restores the empty-query hint when cleared", async () => {
    const user = userEvent.setup();
    render(<DiagnosticFinder trees={searchIndex} />);
    const input = screen.getByRole("searchbox");
    await user.type(input, "ab");
    expect(screen.getByText("Keep typing for a more useful match. Results update as you type.")).toBeInTheDocument();
    await user.clear(input);
    expect(screen.getByText("Results update as you type; no empty search is submitted.")).toBeInTheDocument();
  });

  it("offers every listed brand and appliance category, including zero-result filters", async () => {
    const user = userEvent.setup();
    render(<DiagnosticFinder trees={searchIndex} />);
    expect(screen.getByRole("button", { name: "Candy" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AUX" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Microwave" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Small appliance" })).toBeInTheDocument();
    expect(brands).toHaveLength(30);
    expect(applianceCategories).toHaveLength(8);

    await user.click(screen.getByRole("button", { name: "AUX" }));
    expect(statusText()).toMatch(/0 of 30/);
  });

  it("filters by free-text error code", async () => {
    const user = userEvent.setup();
    render(<DiagnosticFinder trees={searchIndex} />);
    await user.type(screen.getByRole("searchbox"), "e18");
    expect(statusText()).toMatch(/2 of 30/);
    expect(screen.getByText(/Results update as you type/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /LG front-load/i })).not.toBeInTheDocument();
  });

  it("combines brand chips with the query and can clear everything", async () => {
    const user = userEvent.setup();
    render(<DiagnosticFinder trees={searchIndex} />);
    await user.type(screen.getByRole("searchbox"), "draining");
    await user.click(screen.getByRole("button", { name: "LG" }));
    expect(statusText()).toMatch(/0 of 30/);
    expect(screen.getByText(/No published tree matches those filters/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Show all diagnostics/i }));
    expect(statusText()).toMatch(/30 of 30/);
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("toggles chips with aria-pressed", async () => {
    const user = userEvent.setup();
    render(<DiagnosticFinder trees={searchIndex} />);
    const easy = screen.getByRole("button", { name: "Easy" });
    expect(easy).toHaveClass("min-h-[44px]");
    expect(easy).toHaveAttribute("aria-pressed", "false");
    await user.click(easy);
    expect(easy).toHaveAttribute("aria-pressed", "true");
    expect(statusText()).toMatch(/14 of 30/);
  });
});
