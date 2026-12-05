import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { push, pathname } = vi.hoisted(() => ({
  push: vi.fn(),
  pathname: { value: "/diagnose" },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => pathname.value,
  useSearchParams: () => new URLSearchParams(),
}));

import { Header } from "@/components/layout/Header";
import { searchIndex } from "@/data/search-index";
import { MarketProvider, MARKET_STORAGE_KEY } from "@/lib/market/market-context";

beforeEach(() => {
  pathname.value = "/diagnose";
  push.mockReset();
  window.localStorage.clear();
});

describe("Header", () => {
  it("marks the active navigation item", () => {
    render(<Header trees={searchIndex} />);
    expect(screen.getByRole("link", { name: "Diagnostics" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "How it works" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Brands" })).toHaveAttribute("href", "/brands");
    expect(screen.getByRole("link", { name: "Error codes" })).toHaveAttribute("href", "/error-codes");
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("href", "/tools");
  });

  it("marks Tools active on tool routes and the appliance passport", () => {
    pathname.value = "/tools/blink-counter";
    const { rerender } = render(<Header trees={searchIndex} />);
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("aria-current", "page");

    pathname.value = "/my-appliances";
    rerender(<Header trees={searchIndex} />);
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("aria-current", "page");
  });

  it("opens and closes the search dialog", async () => {
    const user = userEvent.setup();
    render(<Header trees={searchIndex} />);

    await user.click(screen.getByRole("button", { name: "Search tools, diagnostics, and error codes" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: /Search tools, diagnostics, and error codes by symptom/ }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the search dialog with Ctrl+K", async () => {
    const user = userEvent.setup();
    render(<Header trees={searchIndex} />);
    await user.keyboard("{Control>}k{/Control}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("toggles the mobile menu", async () => {
    const user = userEvent.setup();
    render(<Header trees={searchIndex} />);

    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("mobile-nav")).toBeInTheDocument();
  });

  it("persists a selected market and exposes the mobile selector in the menu", async () => {
    const user = userEvent.setup();
    render(<MarketProvider><Header trees={searchIndex} /></MarketProvider>);

    const marketSelect = screen.getByRole("combobox", { name: "Market for costs and safety" });
    await user.selectOptions(marketSelect, "UK");
    expect(window.localStorage.getItem(MARKET_STORAGE_KEY)).toBe("UK");

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getAllByLabelText("Market for costs and safety")).toHaveLength(2);
    expect(screen.getAllByLabelText("Market for costs and safety")[1]).toHaveValue("UK");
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
