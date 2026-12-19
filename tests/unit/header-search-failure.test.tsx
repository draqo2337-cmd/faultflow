import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/data/search-index", () => {
  throw new Error("Simulated search index chunk failure");
});

import { Header } from "@/components/layout/Header";

describe("Header search load failure", () => {
  it("shows a retryable accessible error and restores focus and body state on close", async () => {
    const user = userEvent.setup();
    render(<Header />);
    const trigger = screen.getByRole("button", { name: "Search tools, diagnostics, and error codes" });

    await user.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "Search FaultFlow" });
    expect(await screen.findByText("Search could not be loaded.")).toHaveAttribute("role", "status");
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Search could not be loaded.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close search" }));
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(document.body.style.overflow).toBe("");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
