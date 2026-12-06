import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ToolsPage, { metadata } from "@/app/tools/page";

describe("Tools hub", () => {
  it("renders the Model Finder, existing utilities, and the fix-or-replace calculator", () => {
    render(<ToolsPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Tools for appliance owners" })).toBeInTheDocument();
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(
      expect.arrayContaining([
        "/tools/triage-helper",
        "/tools/model-finder",
        "/tools/blink-counter",
        "/tools/warranty-rights",
        "/tools/quote-check",
        "/my-appliances",
        "/tools/energy-waste",
        "/fix-or-replace",
      ]),
    );
    expect(screen.getByText(/stored locally in this browser/i)).toBeInTheDocument();
    expect(screen.getByText(/not legal advice/i)).toBeInTheDocument();
  });

  it("provides distinct metadata and a canonical tools-hub URL", () => {
    expect(metadata.title).toBe("Free Appliance Tools and Calculators");
    expect(metadata.description).toMatch(/blink-code counter.*warranty email helper/i);
    expect(metadata.alternates).toMatchObject({ canonical: "/tools" });
  });
});
