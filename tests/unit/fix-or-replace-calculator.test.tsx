import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { searchParams, push } = vi.hoisted(() => ({
  searchParams: new URLSearchParams("repair=300&currency=GBP"),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams,
  useRouter: () => ({ push }),
  usePathname: () => "/fix-or-replace",
}));

import { FixOrReplaceCalculator } from "@/components/tools/FixOrReplaceCalculator";

beforeEach(() => {
  searchParams.set("repair", "300");
  searchParams.set("currency", "GBP");
  push.mockReset();
});

describe("FixOrReplaceCalculator", () => {
  it("prefills the repair quote and currency from the URL", () => {
    render(<FixOrReplaceCalculator />);
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(300);
    expect(screen.getByRole("button", { name: "GBP" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { name: /Too close to call/i })).toBeInTheDocument();
  });

  it("preserves a zero repair quote and EUR from the quote-check link", () => {
    searchParams.set("repair", "0");
    searchParams.set("currency", "EUR");
    render(<FixOrReplaceCalculator />);
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(0);
    expect(screen.getByRole("button", { name: "EUR" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByText(/€/).length).toBeGreaterThan(0);
  });

  it("switches currency and formats the comparison in that currency", async () => {
    const user = userEvent.setup();
    render(<FixOrReplaceCalculator />);
    expect(screen.getAllByText(/£/).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "USD" }));
    expect(screen.getByRole("button", { name: "USD" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Repair quote \(USD\)/)).toBeInTheDocument();
  });

  it("recommends repair for a cheap repair against an expensive replacement", async () => {
    const user = userEvent.setup();
    render(<FixOrReplaceCalculator />);
    const replacement = screen.getByLabelText(/New appliance price/);
    await user.clear(replacement);
    await user.type(replacement, "2000");
    expect(screen.getByRole("heading", { name: /Repairing looks like the better bet/i })).toBeInTheDocument();
  });

  it("recommends replacement when the repair exceeds the replacement price", async () => {
    const user = userEvent.setup();
    render(<FixOrReplaceCalculator />);
    const repair = screen.getByLabelText(/Repair quote/);
    await user.clear(repair);
    await user.type(repair, "5000");
    expect(screen.getByRole("heading", { name: /Replacement is the stronger case/i })).toBeInTheDocument();
  });

  it("resets to the documented example numbers", async () => {
    const user = userEvent.setup();
    render(<FixOrReplaceCalculator />);
    await user.click(screen.getByRole("button", { name: /Reset example numbers/i }));
    expect(screen.getByLabelText(/Repair quote/)).toHaveValue(150);
  });

  it("explains the assumptions", () => {
    render(<FixOrReplaceCalculator />);
    expect(screen.getByText(/How the estimate works/i)).toBeInTheDocument();
    expect(screen.getByText(/price promise or financial advice/i)).toBeInTheDocument();
  });
});
