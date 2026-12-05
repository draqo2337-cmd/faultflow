import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DiagnosticTreePage from "@/app/diagnose/[brand]/[appliance]/[slug]/page";

describe("diagnostic calculator handoff", () => {
  it("keeps brand and code context without pre-filling an unqualified USD amount", async () => {
    const page = await DiagnosticTreePage({
      params: Promise.resolve({ brand: "bosch", appliance: "washer", slug: "e18-not-draining" }),
    });
    render(page);

    const calculator = screen.getByRole("link", { name: "Open the calculator" });
    expect(calculator).toHaveAttribute("href", "/fix-or-replace?brand=Bosch&code=E18");
    expect(calculator.getAttribute("href")).not.toMatch(/currency=USD|repair=/);
  });
});
