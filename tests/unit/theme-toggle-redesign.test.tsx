import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

describe("theme-toggle redesign", () => {
  it("keeps the menu aligned to the logical inline end and uses start-aligned labels", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button", { name: /Change theme/ }));
    const menu = screen.getByRole("menu", { name: "Colour theme" });
    expect(menu).toHaveClass("end-0");
    expect(menu).not.toHaveClass("right-0");

    for (const item of screen.getAllByRole("menuitemradio")) {
      expect(item).toHaveClass("text-start");
      expect(item).not.toHaveClass("text-left");
    }
  });

  it("supports menu keyboard navigation and returns focus to the trigger on Escape", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    const trigger = screen.getByRole("button", { name: /Change theme/ });
    await user.click(trigger);

    const options = screen.getAllByRole("menuitemradio");
    const selected = screen.getByRole("menuitemradio", { checked: true });
    expect(selected).toHaveFocus();
    const selectedIndex = options.indexOf(selected);

    await user.keyboard("{ArrowDown}");
    expect(options[(selectedIndex + 1) % options.length]).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(selected).toHaveFocus();
    await user.keyboard("{Home}");
    expect(options[0]).toHaveFocus();
    await user.keyboard("{End}");
    expect(options[options.length - 1]).toHaveFocus();
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveFocus();
  });
});
