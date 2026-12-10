import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/mascot/FlowyPlayground", () => ({
  FlowyPlayground: () => <div data-testid="flowy-physics-loaded" />,
}));

import { DeferredFlowyPlayground, FLOWY_PLAYGROUND_IDLE_DELAY_MS } from "@/components/mascot/DeferredFlowyPlayground";

describe("DeferredFlowyPlayground", () => {
  it("keeps the physics playground out of initial mount and loads it after the idle fallback", async () => {
    render(<DeferredFlowyPlayground />);
    expect(screen.queryByTestId("flowy-physics-loaded")).not.toBeInTheDocument();

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, FLOWY_PLAYGROUND_IDLE_DELAY_MS + 25));
    });
    expect(await screen.findByTestId("flowy-physics-loaded")).toBeInTheDocument();
  });

  it("starts loading on the first keyboard interaction rather than waiting on the timer", async () => {
    render(<DeferredFlowyPlayground />);
    fireEvent.keyDown(window, { key: "Tab" });

    expect(await screen.findByTestId("flowy-physics-loaded")).toBeInTheDocument();
  });
});
