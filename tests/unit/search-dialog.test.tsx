import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import { SearchDialog } from "@/components/search/SearchDialog";
import { searchIndex } from "@/data/search-index";

describe("SearchDialog", () => {
  it("renders nothing while closed", () => {
    render(<SearchDialog trees={searchIndex} open={false} onClose={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("portals the overlay to body so fixed positioning is not clipped by the header", () => {
    render(
      <header className="sticky backdrop-blur">
        <SearchDialog trees={searchIndex} open onClose={vi.fn()} />
      </header>,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog.closest("header")).toBeNull();
    expect(document.body).toContainElement(dialog);
  });

  it("lists results and opens the highlighted tree with Enter", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SearchDialog trees={searchIndex} open onClose={onClose} />);

    const combobox = screen.getByRole("combobox");
    await user.type(combobox, "e18");

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent(/Bosch Washer E18/i);
    expect(combobox).toHaveAttribute("aria-activedescendant", options[0].id);

    await user.keyboard("{Enter}");
    expect(push).toHaveBeenCalledWith("/diagnose/bosch/washer/e18-not-draining");
    expect(onClose).toHaveBeenCalled();
  });

  it("navigates with arrow keys", async () => {
    const user = userEvent.setup();
    render(<SearchDialog trees={searchIndex} open onClose={vi.fn()} />);
    const combobox = screen.getByRole("combobox");
    await user.type(combobox, "draining");

    const options = screen.getAllByRole("option");
    expect(options.length).toBeGreaterThan(1);
    await user.keyboard("{ArrowDown}");
    expect(options[1]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowUp}");
    expect(options[0]).toHaveAttribute("aria-selected", "true");
  });

  it("closes on Escape and offers suggestions", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SearchDialog trees={searchIndex} open onClose={onClose} />);

    expect(screen.getByRole("button", { name: "Clean light" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clean light" }));
    expect(screen.getByRole("combobox")).toHaveValue("Clean light");
    expect(screen.getAllByRole("option").length).toBe(1);

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });

  it("shows an empty state with a request link", async () => {
    const user = userEvent.setup();
    render(<SearchDialog trees={searchIndex} open onClose={vi.fn()} />);
    await user.type(screen.getByRole("combobox"), "microwave");
    expect(screen.getByText(/No diagnostic tree matches/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Request a diagnostic tree/i })).toBeInTheDocument();
  });

  it("closes from the close button", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SearchDialog trees={searchIndex} open onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Close search" }));
    expect(onClose).toHaveBeenCalled();
  });
});
