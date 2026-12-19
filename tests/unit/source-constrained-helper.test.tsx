import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => undefined }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import Home from "@/app/page";
import DiagnoseIndexPage from "@/app/diagnose/page";
import ToolsPage from "@/app/tools/page";
import TriageHelperPage, { metadata as triageHelperMetadata } from "@/app/tools/triage-helper/page";
import { SourceConstrainedHelper } from "@/components/search/SourceConstrainedHelper";

async function searchFor(query: string) {
  const user = userEvent.setup();
  render(<SourceConstrainedHelper />);
  await user.type(screen.getByRole("searchbox", { name: "What is the appliance doing?" }), query);
  await user.click(screen.getByRole("button", { name: /Find sourced matches/i }));
  await screen.findByText("Your description");
  return user;
}

describe("SourceConstrainedHelper", () => {
  it("shows the spec sample’s exact Bosch guide route and official source citation", async () => {
    await searchFor("bosch dishwasher E15 water in base");
    const results = screen.getByRole("region", { name: /An assistant that isn’t allowed to guess/i });
    expect(within(results).getByRole("link", { name: /Open guided diagnostic/i })).toHaveAttribute("href", "/diagnose/bosch/dishwasher/e15-basepan-water");
    expect(within(results).getByRole("link", { name: /View code guide/i })).toHaveAttribute("href", "/error-codes/bosch/e15");
    expect(within(results).getByRole("link", { name: /Bosch Dishwasher Error Codes/i })).toHaveAttribute("href", "https://www.bosch-home.com/us/owner-support/dishwashers/error-codes");
  });

  it("surfaces an immediate safety callout and Emergency Mode before matched results", async () => {
    await searchFor("Bosch dishwasher E15 with water leaking near an outlet");
    const emergencyLink = screen.getByRole("link", { name: /Open 60-second Emergency Mode/i });
    expect(emergencyLink).toHaveAttribute("href", "/emergency");
    const results = screen.getByRole("region", { name: /An assistant that isn’t allowed to guess/i });
    const safetyHeading = within(results).getByRole("heading", { name: /Safety first/i });
    const diagnosticHeading = within(results).getByRole("heading", { name: /Bosch Dishwasher E15 — Leak Protection/i });
    expect(safetyHeading.compareDocumentPosition(diagnosticHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("abstains honestly and offers only existing supported resources on no match", async () => {
    await searchFor("toaster vibrates in a strange pattern");
    expect(screen.getByRole("heading", { name: "We won’t guess" })).toBeInTheDocument();
    expect(screen.getByText(/We don’t have a verified source-backed match for this exact symptom yet/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Blink counter" })).toHaveAttribute("href", "/tools/blink-counter");
    expect(screen.getByRole("link", { name: "Browse brands" })).toHaveAttribute("href", "/brands");
    expect(screen.getByRole("link", { name: "Request a guide" })).toHaveAttribute("href", "/contact");
    expect(screen.queryByRole("link", { name: /Open guided diagnostic/i })).not.toBeInTheDocument();
  });

  it("mounts a usable helper on the homepage, diagnostics index, and dedicated tools route", () => {
    const { unmount } = render(<Home />);
    expect(screen.getByRole("heading", { name: /An assistant that isn’t allowed to guess/i })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "What is the appliance doing?" })).toBeInTheDocument();
    unmount();

    const diagnose = render(<DiagnoseIndexPage />);
    expect(screen.getByRole("heading", { name: /An assistant that isn’t allowed to guess/i })).toBeInTheDocument();
    diagnose.unmount();

    render(<TriageHelperPage />);
    expect(screen.getByRole("heading", { level: 1, name: /Describe the fault in your own words/i })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "What is the appliance doing?" })).toBeInTheDocument();
  });

  it("does not start loading records for an empty or too-short query", async () => {
    const user = userEvent.setup();
    render(<SourceConstrainedHelper />);
    const input = screen.getByRole("searchbox", { name: "What is the appliance doing?" });
    const submit = screen.getByRole("button", { name: /Find sourced matches/i });
    expect(submit).toBeDisabled();
    await user.type(input, "ab");
    expect(submit).toBeDisabled();
    expect(screen.getByText(/Enter at least 3 characters to enable search/)).toBeInTheDocument();
    expect(screen.queryByText("Your description")).not.toBeInTheDocument();
  });

  it("reports the real checked-source count alongside a matched diagnostic", async () => {
    await searchFor("Bosch washer E18 not draining");
    const coverage = screen.getByText("Partially source-checked · 2/4");
    expect(coverage).toHaveAttribute("aria-label", expect.stringContaining("Counts include only cited records already marked checked"));
  });

  it("lists the dedicated helper from the tools hub", () => {
    render(<ToolsPage />);
    expect(screen.getByRole("link", { name: /Source-constrained symptom helper/ })).toHaveAttribute("href", "/tools/triage-helper");
  });

  it("uses the existing shared Open Graph image for the helper route", () => {
    expect(triageHelperMetadata.openGraph?.images).toEqual(expect.arrayContaining([expect.objectContaining({ url: expect.stringMatching(/\/opengraph-image$/) })]));
  });
});
