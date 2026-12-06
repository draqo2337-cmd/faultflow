import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { blinkCodeEntries, findBlinkCode } from "@/data/blink-codes";
import { BlinkCounter } from "@/components/tools/BlinkCounter";

afterEach(() => vi.useRealTimers());

describe("BlinkCounter", () => {
  it("counts taps and supports native Spacebar activation", async () => {
    const user = userEvent.setup();
    render(<BlinkCounter />);
    const button = screen.getByRole("button", { name: /tap every time the light blinks/i });

    await user.click(button);
    await user.keyboard("[Space]");

    expect(screen.getByRole("status")).toHaveTextContent("2 blinks counted");
    expect(screen.getByLabelText("2 blinks counted")).toBeInTheDocument();
  });

  it("completes a cycle automatically after a pause longer than 2.5 seconds", async () => {
    vi.useFakeTimers();
    render(<BlinkCounter />);
    const button = screen.getByRole("button", { name: /tap every time the light blinks/i });

    fireEvent.click(button);
    fireEvent.click(button);
    expect(screen.getByRole("status")).toHaveTextContent("2 blinks counted");

    act(() => {
      vi.advanceTimersByTime(2_501);
    });

    expect(screen.getByRole("status")).toHaveTextContent("Cycle complete: 2 blinks.");
  });

  it("offers a large touch target and resets the current count", async () => {
    const user = userEvent.setup();
    render(<BlinkCounter />);
    const tapButton = screen.getByRole("button", { name: /tap every time the light blinks/i });

    expect(tapButton).toHaveClass("min-h-[72px]");
    await user.click(tapButton);
    await user.click(tapButton);
    await user.click(screen.getByRole("button", { name: /reset counter/i }));

    expect(screen.getByLabelText("0 blinks counted")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("No blinks counted yet.");
  });

  it("supports arrow-key selection between the manual and camera tabs without requesting permission", async () => {
    const user = userEvent.setup();
    render(<BlinkCounter />);
    const manualTab = screen.getByRole("tab", { name: "Tap Manually" });
    const cameraTab = screen.getByRole("tab", { name: "Scan with Camera" });

    expect(manualTab).toHaveAttribute("tabindex", "0");
    expect(cameraTab).toHaveAttribute("tabindex", "-1");
    manualTab.focus();
    await user.keyboard("{ArrowRight}");

    expect(cameraTab).toHaveAttribute("aria-selected", "true");
    expect(cameraTab).toHaveFocus();
    expect(screen.getByRole("tabpanel", { name: "Scan with Camera" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start camera" })).toBeInTheDocument();
  });

  it("shows an honest empty state when no cited mapping exists", () => {
    vi.useFakeTimers();
    render(<BlinkCounter />);
    const applianceSelect = screen.getByLabelText("Appliance");
    const brandSelect = screen.getByLabelText("Brand");
    fireEvent.change(brandSelect, { target: { value: "whirlpool" } });
    fireEvent.change(applianceSelect, { target: { value: "microwave" } });

    const missingCount = Array.from({ length: 1_000 }, (_, index) => index + 1).find(
      (count) => !findBlinkCode("whirlpool", "microwave", count),
    );
    expect(missingCount).toBeDefined();
    const tapButton = screen.getByRole("button", { name: /tap every time the light blinks/i });
    for (let index = 0; index < missingCount!; index += 1) fireEvent.click(tapButton);
    act(() => vi.advanceTimersByTime(2_501));

    expect(screen.getByRole("heading", { name: /no cited code match found/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse this brand’s error-code catalog/i })).toHaveAttribute(
      "href",
      "/error-codes?brand=whirlpool&appliance=microwave",
    );
  });

  it.skipIf(blinkCodeEntries.length === 0)("shows the source and FaultFlow link for a verified match", () => {
    vi.useFakeTimers();
    const entry = blinkCodeEntries[0]!;
    render(<BlinkCounter />);
    fireEvent.change(screen.getByLabelText("Brand"), { target: { value: entry.brand } });
    fireEvent.change(screen.getByLabelText("Appliance"), { target: { value: entry.appliance } });
    fireEvent.change(screen.getByLabelText("Indicator in your model manual"), { target: { value: entry.indicator } });

    const tapButton = screen.getByRole("button", { name: /tap every time the light blinks/i });
    for (let index = 0; index < entry.blinkCount; index += 1) fireEvent.click(tapButton);
    act(() => vi.advanceTimersByTime(2_501));

    const blinkLabel = entry.blinkCount === 1 ? "blink" : "blinks";
    expect(screen.getByRole("heading", { name: new RegExp(`${entry.blinkCount} ${blinkLabel} — ${entry.code}`) })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open related faultflow guide/i })).toHaveAttribute("href", entry.faultflowHref);
    expect(screen.getByRole("link", { name: new RegExp(`${entry.source.publisher} source`) })).toHaveAttribute("href", entry.source.url);
    expect(screen.getByText(entry.modelScopeNote)).toBeInTheDocument();
  });
});
