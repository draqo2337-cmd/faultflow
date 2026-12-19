import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => undefined }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import Home from "@/app/page";
import HowItWorksPage from "@/app/how-it-works/page";
import { Header } from "@/components/layout/Header";
import { applianceCategories } from "@/data/catalog";
import { getSiteMetrics } from "@/lib/metrics";

describe("Phase 1 homepage redesign", () => {
  it("renders all eight appliance categories as direct, accessible catalog links", () => {
    const { container } = render(<Home />);
    expect(applianceCategories).toHaveLength(8);

    for (const category of applianceCategories) {
      const tile = screen.getByRole("link", { name: new RegExp(`^${category.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) });
      expect(tile).toHaveAttribute("href", `/error-codes?appliance=${category.slug}`);
      expect(tile).toHaveClass("min-h-[84px]");
      expect(within(tile).getByText(category.label)).toBeInTheDocument();
      expect(tile.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    }
    expect(container.querySelectorAll('svg[aria-hidden="true"]').length).toBeGreaterThanOrEqual(8);
  });

  it("shows a real full-width mobile search control and opens the shared guide finder", async () => {
    const user = userEvent.setup();
    const addListener = vi.spyOn(window, "addEventListener");
    const dispatch = vi.spyOn(window, "dispatchEvent");
    render(<><Header /><Home /></>);
    expect(addListener).toHaveBeenCalledWith("faultflow:open-search", expect.any(Function));
    const search = screen.getByRole("button", { name: /Search an error code, symptom, brand, or model/ });
    expect(search).toHaveClass("min-h-[56px]", "w-full");

    await user.click(search);
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: "faultflow:open-search" }));
    expect(await screen.findByRole("combobox", { name: /Search tools, diagnostics, and error codes by symptom/ }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
  });

  it("keeps the above-the-fold trust points concise and reports live catalog metrics", () => {
    render(<Home />);
    const metrics = getSiteMetrics();
    const glance = screen.getByRole("list", { name: "FaultFlow at a glance" });
    expect(glance).toHaveTextContent(`${metrics.errorCodeEntries} code guides`);
    expect(glance).toHaveTextContent(`${metrics.brandsListed} brands`);
    expect(glance).toHaveTextContent(`${metrics.linkedSources} cited tree references`);
    expect(glance).toHaveTextContent("Free; no on-page ads");
    expect(screen.getByText(/Cited, not guessed/)).toBeInTheDocument();
    expect(screen.queryByText(/reports to unlock percentages/i)).not.toBeInTheDocument();
  });

  it("explains the actual repair-versus-replacement comparison inputs", () => {
    render(<Home />);
    expect(screen.getByText(/Compare the repair quote, replacement price, and appliance age/)).toBeInTheDocument();
    expect(screen.getByText(/repair and upkeep over five years against replacing now/)).toBeInTheDocument();
  });

  it("keeps urgent emergency access separate from everyday quick actions", () => {
    render(<Home />);
    const actions = screen.getByRole("navigation", { name: "Quick actions" });
    expect(screen.getByRole("link", { name: /60-Second Emergency Mode/ })).toHaveAttribute("href", "/emergency");
    expect(within(actions).getByRole("link", { name: /Count LED blinks/ })).toHaveAttribute("href", "/tools/blink-counter");
    expect(within(actions).getByRole("link", { name: /Open Quote Shield/ })).toHaveAttribute("href", "/tools/quote-check");
    for (const link of within(actions).getAllByRole("link")) expect(link).toHaveClass("min-h-[64px]");
  });

  it("keeps the temporary Emergency destination anchored to the existing safety section", () => {
    render(<HowItWorksPage />);
    expect(document.getElementById("safety-title")).toHaveTextContent("Safety comes before diagnosis");
  });
});
