import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePathname } from "next/navigation";
import { FlowyProvider, useFlowy } from "@/components/mascot/FlowyProvider";
import { FLOWY_SNOOZE_STORAGE_KEY } from "@/lib/mascot/flowy-state";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/") }));

function Probe() {
  const flowy = useFlowy();
  return (
    <section>
      <output data-testid="state">{JSON.stringify({
        mood: flowy.mood,
        prop: flowy.prop,
        messageKey: flowy.messageKey,
        safetyMode: flowy.safetyMode,
        snoozed: flowy.isSnoozed,
        ready: flowy.isReady,
        open: flowy.isOpen,
        emergency: flowy.isEmergencyPage,
      })}</output>
      <button type="button" onClick={() => flowy.setMood("surprised")}>surprise</button>
      <button type="button" onClick={() => flowy.say("flowy.intro")}>say</button>
      <button type="button" onClick={() => flowy.triggerCelebration()}>celebrate</button>
      <button type="button" onClick={() => flowy.triggerSafetyMode(true)}>safety on</button>
      <button type="button" onClick={() => flowy.triggerSafetyMode(false)}>safety off</button>
      <button type="button" onClick={() => flowy.triggerQuoteReaction("red_flag")}>red flag</button>
      <button type="button" onClick={() => flowy.triggerQuoteReaction("high")}>high</button>
      <button type="button" onClick={() => flowy.triggerQuoteReaction("fair")}>fair</button>
      <button type="button" onClick={() => flowy.triggerDarkModeReveal(() => flowy.setMood("flashlight"))}>dark reveal</button>
      <button type="button" onClick={() => flowy.toggleSnooze()}>toggle snooze</button>
      <button type="button" onClick={() => flowy.setOpen(true)}>open drawer</button>
    </section>
  );
}

function state() {
  return JSON.parse(screen.getByTestId("state").textContent ?? "{}") as Record<string, unknown>;
}

function mount() {
  return render(<FlowyProvider><Probe /></FlowyProvider>);
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.mocked(usePathname).mockReturnValue("/");
});

describe("FlowyProvider", () => {
  it("starts in a stable idle state and exposes the semantic interaction API", async () => {
    mount();
    await waitFor(() => expect(state().ready).toBe(true));
    expect(state()).toMatchObject({ mood: "idle", prop: "none", open: false });
    fireEvent.click(screen.getByRole("button", { name: "surprise" }));
    expect(state().mood).toBe("surprised");
    fireEvent.click(screen.getByRole("button", { name: "say" }));
    expect(state().messageKey).toBe("flowy.intro");
    fireEvent.click(screen.getByRole("button", { name: "open drawer" }));
    expect(state().open).toBe(true);
  });

  it("dons safety goggles in safety mode and suppresses celebrations until cleared", async () => {
    mount();
    await waitFor(() => expect(state().ready).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "safety on" }));
    expect(state()).toMatchObject({ mood: "serious", prop: "goggles", safetyMode: true });
    fireEvent.click(screen.getByRole("button", { name: "celebrate" }));
    expect(state().mood).toBe("serious");
    fireEvent.click(screen.getByRole("button", { name: "safety off" }));
    expect(state()).toMatchObject({ mood: "idle", prop: "none", safetyMode: false });
    fireEvent.click(screen.getByRole("button", { name: "celebrate" }));
    expect(state()).toMatchObject({ mood: "celebrate", prop: "wrench", messageKey: "flowy.celebrationThanks" });
  });

  it("maps quote verdicts to calm deterministic moods and props", async () => {
    mount();
    await waitFor(() => expect(state().ready).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "red flag" }));
    expect(state()).toMatchObject({ mood: "detective", prop: "magnifier" });
    fireEvent.click(screen.getByRole("button", { name: "high" }));
    expect(state()).toMatchObject({ mood: "serious", prop: "none" });
    fireEvent.click(screen.getByRole("button", { name: "fair" }));
    expect(state()).toMatchObject({ mood: "happy", prop: "none" });
  });

  it("keeps the dark-reveal contract non-blocking via its immediate fallback callback", async () => {
    mount();
    await waitFor(() => expect(state().ready).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "dark reveal" }));
    expect(state().mood).toBe("flashlight");
    expect(state().prop).toBe("flashlight");
  });

  it("hydrates and persists snooze preference only in the browser", async () => {
    window.localStorage.setItem(FLOWY_SNOOZE_STORAGE_KEY, "true");
    mount();
    await waitFor(() => expect(state()).toMatchObject({ ready: true, snoozed: true }));
    fireEvent.click(screen.getByRole("button", { name: "toggle snooze" }));
    expect(state().snoozed).toBe(false);
    expect(window.localStorage.getItem(FLOWY_SNOOZE_STORAGE_KEY)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "toggle snooze" }));
    expect(window.localStorage.getItem(FLOWY_SNOOZE_STORAGE_KEY)).toBe("true");
  });

  it("does not access browser storage during server rendering", () => {
    const getItem = vi.spyOn(Storage.prototype, "getItem");
    const markup = renderToString(<FlowyProvider><Probe /></FlowyProvider>);
    expect(markup).toContain('data-testid="state"');
    expect(getItem).not.toHaveBeenCalled();
  });

  it("survives blocked localStorage without preventing provider readiness or snooze", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("blocked"); });
    mount();
    await waitFor(() => expect(state().ready).toBe(true));
    expect(state().snoozed).toBe(false);
    act(() => fireEvent.click(screen.getByRole("button", { name: "toggle snooze" })));
    expect(state().snoozed).toBe(true);
  });

  it("marks the emergency route so the global stage can render nothing there", async () => {
    vi.mocked(usePathname).mockReturnValue("/emergency/water-leak");
    mount();
    await waitFor(() => expect(state().ready).toBe(true));
    expect(state().emergency).toBe(true);
  });

  it("rejects consumers mounted outside the provider", () => {
    function Unwrapped() {
      useFlowy();
      return null;
    }
    expect(() => render(<Unwrapped />)).toThrow("useFlowy must be used within a FlowyProvider");
  });
});
