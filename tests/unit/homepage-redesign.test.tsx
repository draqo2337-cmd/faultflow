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
import { searchIndex } from "@/data/search-index";
import { getSiteMetrics } from "@/lib/metrics";

describe("Phase 1 homepage redesign", () => {
  it("renders all eight accessible appliance category tiles with sharp inline SVGs and working catalog filters", () => {
    const { container } = render(<Home />);
    expect(applianceCategories).toHaveLength(8);

    for (const category of applianceCategories) {
      const tile = screen.getByRole("link", { name: new RegExp(`^${category.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) });
      expect(tile).toHaveAttribute("href", `/error-codes?appliance=${category.slug}`);
      expect(tile).toHaveClass("min-h-[104px]");
      expect(within(tile).getByText(category.label)).toBeInTheDocument();
      expect(tile.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    }
    expect(container.querySelectorAll('svg[aria-hidden="true"]').length).toBeGreaterThanOrEqual(8);
  });

  it("shows a real full-width mobile search control and opens the shared guide finder", async () => {
    const user = userEvent.setup();
    render(<><Header trees={searchIndex} /><Home /></>);
    const search = screen.getByRole("button", { name: /Search an error code, symptom, brand, or model/ });
    expect(search).toHaveClass("min-h-[56px]", "w-full");

    await user.click(search);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the above-the-fold trust points concise and reports live catalog metrics", () => {
    render(<Home />);
    const metrics = getSiteMetrics();
    const glance = screen.getByRole("list", { name: "FaultFlow at a glance" });
    expect(glance).toHaveTextContent(`${metrics.errorCodeEntries} code guides`);
    expect(glance).toHaveTextContent(`${metrics.brandsListed} brands`);
    expect(glance).toHaveTextContent(`${metrics.linkedSources} cited tree references`);
    expect(glance).toHaveTextContent("Free & ad-free");
    expect(screen.getByText(/Cited, not guessed/)).toBeInTheDocument();
    expect(screen.queryByText(/reports to unlock percentages/i)).not.toBeInTheDocument();
  });

  it("links quick actions to existing safety, blink-counter, and quote-check experiences", () => {
    render(<Home />);
    const actions = screen.getByRole("navigation", { name: "Quick actions" });
    expect(within(actions).getByRole("link", { name: /Safety before diagnosis/ })).toHaveAttribute("href", "/how-it-works#safety-title");
    expect(within(actions).getByRole("link", { name: /Count LED blinks/ })).toHaveAttribute("href", "/tools/blink-counter");
    expect(within(actions).getByRole("link", { name: /Review a repair quote/ })).toHaveAttribute("href", "/tools/quote-check");
    for (const link of within(actions).getAllByRole("link")) expect(link).toHaveClass("min-h-[72px]");
  });

  it("keeps the temporary Emergency destination anchored to the existing safety section", () => {
    render(<HowItWorksPage />);
    expect(document.getElementById("safety-title")).toHaveTextContent("Safety comes before diagnosis");
  });
});
