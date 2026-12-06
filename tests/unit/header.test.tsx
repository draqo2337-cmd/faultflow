import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { pathname } = vi.hoisted(() => ({ pathname: { value: "/diagnose" } }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => pathname.value,
  useSearchParams: () => new URLSearchParams(),
}));

import { Header } from "@/components/layout/Header";
import { searchIndex } from "@/data/search-index";
import { MarketProvider, MARKET_STORAGE_KEY } from "@/lib/market/market-context";

beforeEach(() => {
  pathname.value = "/diagnose";
  window.localStorage.clear();
  document.body.style.overflow = "";
});

describe("Header", () => {
  it("shows the three navigation pillars and links the Find a Problem menu to existing hubs", async () => {
    const user = userEvent.setup();
    render(<Header trees={searchIndex} />);

    expect(screen.getByText("Find a Problem")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("href", "/tools");
    expect(screen.getByRole("link", { name: "Emergency safety guidance" })).toHaveAttribute("href", "/emergency");

    await user.click(screen.getByText("Find a Problem"));
    const findMenu = screen.getByText("Find a Problem").closest("details");
    expect(findMenu?.open).toBe(true);
    expect(within(findMenu as HTMLElement).getByRole("link", { name: "Guided diagnostics" })).toHaveAttribute("href", "/diagnose");
    expect(within(findMenu as HTMLElement).getByRole("link", { name: "Error-code library" })).toHaveAttribute("href", "/error-codes");
    expect(within(findMenu as HTMLElement).getByRole("link", { name: "Browse by brand" })).toHaveAttribute("href", "/brands");
  });

  it("marks the Find a Problem pillar active on a diagnostic route", () => {
    pathname.value = "/diagnose/samsung";
    render(<Header trees={searchIndex} />);
    expect(screen.getByText("Find a Problem").closest("summary")).toHaveAttribute("aria-current", "page");
  });

  it("keeps every existing tool route reachable from the mobile menu", async () => {
    const user = userEvent.setup();
    render(<Header trees={searchIndex} />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const menu = screen.getByRole("dialog", { name: "Navigation menu" });

    for (const [label, href] of [
      ["All tools", "/tools"],
      ["Symptom helper", "/tools/triage-helper"],
      ["Blink counter", "/tools/blink-counter"],
      ["Quote Shield", "/tools/quote-check"],
      ["Fix or replace", "/fix-or-replace"],
      ["Warranty rights", "/tools/warranty-rights"],
      ["Model finder", "/tools/model-finder"],
      ["My appliances", "/my-appliances"],
      ["Emergency safety guidance", "/emergency"],
    ]) {
      expect(within(menu).getByRole("link", { name: label })).toHaveAttribute("href", href);
    }
  });

  it("opens and closes the search dialog from the header and Ctrl+K", async () => {
    const user = userEvent.setup();
    render(<Header trees={searchIndex} />);

    await user.click(screen.getByRole("button", { name: "Search tools, diagnostics, and error codes" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: /Search tools, diagnostics, and error codes by symptom/ }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.keyboard("{Control>}k{/Control}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("focuses the mobile drawer, traps focus, closes on Escape, and restores focus", async () => {
    const user = userEvent.setup();
    render(<Header trees={searchIndex} />);

    const toggle = screen.getByRole("button", { name: "Open menu" });
    await user.click(toggle);
    const menu = screen.getByRole("dialog", { name: "Navigation menu" });
    const closeButton = within(menu).getByRole("button", { name: "Close menu" });
    expect(closeButton).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Shift>}{Tab}{/Shift}");
    const focusable = menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])');
    expect(document.activeElement).toBe(focusable[focusable.length - 1]);
    await user.keyboard("{Tab}");
    expect(closeButton).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Navigation menu" })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(toggle).toHaveFocus();
  });

  it("opens search from the mobile drawer and keeps its market selector available", async () => {
    const user = userEvent.setup();
    render(<MarketProvider><Header trees={searchIndex} /></MarketProvider>);

    const marketSelect = screen.getByRole("combobox", { name: "Market for costs and safety" });
    await user.selectOptions(marketSelect, "UK");
    expect(window.localStorage.getItem(MARKET_STORAGE_KEY)).toBe("UK");

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const menu = screen.getByRole("dialog", { name: "Navigation menu" });
    const marketSelectors = within(menu).getAllByLabelText("Market for costs and safety");
    expect(marketSelectors).toHaveLength(1);
    expect(marketSelectors[0]).toHaveValue("UK");

    await user.click(within(menu).getByRole("button", { name: "Search guides, codes, and symptoms" }));
    expect(screen.getByRole("dialog", { name: /Search/ })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Navigation menu" })).not.toBeInTheDocument();
  });

  it("changes and persists the colour theme", async () => {
    const user = userEvent.setup();
    render(<Header trees={searchIndex} />);

    await user.click(screen.getByRole("button", { name: /Colour theme/ }));
    await user.click(screen.getByRole("menuitemradio", { name: "Dark" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem("faultflow:theme")).toBe("dark");

    await user.click(screen.getByRole("button", { name: /Colour theme/ }));
    await user.click(screen.getByRole("menuitemradio", { name: "System" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
  });
});
