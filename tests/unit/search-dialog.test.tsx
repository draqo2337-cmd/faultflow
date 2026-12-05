import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import { SearchDialog } from "@/components/search/SearchDialog";
import { globalSearchIndex } from "@/data/search-index";

beforeEach(() => push.mockReset());

describe("SearchDialog", () => {
  it("renders nothing while closed", () => {
    render(<SearchDialog trees={globalSearchIndex} open={false} onClose={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("portals the overlay to body so fixed positioning is not clipped by the header", () => {
    render(<header className="sticky backdrop-blur"><SearchDialog trees={globalSearchIndex} open onClose={vi.fn()} /></header>);
    const dialog = screen.getByRole("dialog");
    expect(dialog.closest("header")).toBeNull();
    expect(document.body).toContainElement(dialog);
  });

  it("lists diagnostic and code results and opens the selected tree", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SearchDialog trees={globalSearchIndex} open onClose={onClose} />);
    const combobox = screen.getByRole("combobox");
    expect(combobox).not.toHaveClass("outline-none");
    await user.type(combobox, "e18");
    const options = screen.getAllByRole("option");
    const diagnostic = options.find((option) => option.textContent?.includes("Bosch Washer E18"));
    expect(diagnostic).toBeDefined();
    await user.click(diagnostic!);
    expect(push).toHaveBeenCalledWith("/diagnose/bosch/washer/e18-not-draining");
    expect(onClose).toHaveBeenCalled();
  });

  it("indexes error-code records and navigates to their dedicated page", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SearchDialog trees={globalSearchIndex} open onClose={onClose} />);
    await user.type(screen.getByRole("combobox"), "4C");
    const result = screen.getAllByRole("option").find((option) => option.textContent?.includes("Error code"));
    expect(result).toBeDefined();
    await user.click(result!);
    expect(push).toHaveBeenCalledWith(expect.stringMatching(/^\/error-codes\/samsung\//));
  });

  it("finds diagnostic guidance from a homeowner symptom phrase", async () => {
    const user = userEvent.setup();
    render(<SearchDialog trees={globalSearchIndex} open onClose={vi.fn()} />);
    await user.type(screen.getByRole("combobox"), "not spinning");
    expect(screen.getAllByRole("option").some((option) => option.textContent?.includes("LG Washer UE"))).toBe(true);
  });

  it("searches utility tools and navigates to their route", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SearchDialog trees={globalSearchIndex} open onClose={onClose} />);
    await user.type(screen.getByRole("combobox"), "warranty rights");
    const result = screen.getAllByRole("option").find((option) => option.textContent?.includes("Warranty rights"));
    expect(result).toBeDefined();
    expect(result).toHaveTextContent("Tool · FaultFlow");
    await user.click(result!);
    expect(push).toHaveBeenCalledWith("/tools/warranty-rights");
    expect(onClose).toHaveBeenCalled();
  });

  it("searches brand hubs and opens the canonical brand landing page", async () => {
    const user = userEvent.setup();
    render(<SearchDialog trees={globalSearchIndex} open onClose={vi.fn()} />);
    await user.type(screen.getByRole("combobox"), "Miele");
    const result = screen.getAllByRole("option").find((option) => option.textContent?.includes("Brand hub · Miele"));
    expect(result).toBeDefined();
    await user.click(result!);
    expect(push).toHaveBeenCalledWith("/diagnose/miele");
  });

  it("navigates result options with arrow keys", async () => {
    const user = userEvent.setup();
    render(<SearchDialog trees={globalSearchIndex} open onClose={vi.fn()} />);
    const combobox = screen.getByRole("combobox");
    await user.type(combobox, "draining");
    const options = screen.getAllByRole("option");
    expect(options.length).toBeGreaterThan(1);
    await user.keyboard("{ArrowDown}");
    expect(options[1]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowUp}");
    expect(options[0]).toHaveAttribute("aria-selected", "true");
  });

  it("closes on Escape and offers catalog code suggestions", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SearchDialog trees={globalSearchIndex} open onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "E15" }));
    expect(screen.getByRole("combobox")).toHaveValue("E15");
    expect(screen.getAllByRole("option").some((option) => option.textContent?.includes("Bosch"))).toBe(true);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });

  it("shows three guided paths in the empty state", async () => {
    const user = userEvent.setup();
    render(<SearchDialog trees={globalSearchIndex} open onClose={vi.fn()} />);
    await user.type(screen.getByRole("combobox"), "microwave nonexistent-fault");
    expect(screen.getByText(/No tool, brand, diagnostic, or error-code result matches/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Count the blinking lights/i })).toHaveAttribute("href", "/tools/blink-counter");
    expect(screen.getByRole("link", { name: "Symptoms" })).toHaveAttribute("href", "/diagnose");
    expect(screen.getByRole("link", { name: "Brands" })).toHaveAttribute("href", "/brands");
    expect(screen.getByRole("link", { name: /Request a missing code or model/i })).toHaveAttribute("href", "/contact");
  });

  it("closes from the close button", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SearchDialog trees={globalSearchIndex} open onClose={onClose} />);
    const closeButton = screen.getByRole("button", { name: "Close search" });
    expect(closeButton).toHaveClass("h-11", "w-11");
    expect(closeButton).not.toHaveClass("outline-none");
    await user.click(closeButton);
    expect(onClose).toHaveBeenCalled();
  });
});
