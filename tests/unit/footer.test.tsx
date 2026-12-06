import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/layout/Footer";

describe("Footer legal and trust navigation", () => {
  it("links to all required pages and routes content reports to the on-site contact form", async () => {
    render(await Footer());
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/contact");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy-policy");
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
    const reportLink = screen.getByRole("link", { name: "Report a content issue" });
    expect(reportLink).toHaveAttribute("href", "/contact#contact-form");
    expect(reportLink).toHaveClass("min-h-[44px]");
    expect(screen.queryByRole("link", { name: /verification checklist/i })).not.toBeInTheDocument();
  });
});
