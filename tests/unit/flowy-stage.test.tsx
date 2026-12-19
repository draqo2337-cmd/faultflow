import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePathname } from "next/navigation";
import { FlowyStage, FLOWY_AUTO_DARK_DELAY_MS, FLOWY_AUTO_DARK_FLIGHT_DELAY_MS, FLOWY_AUTO_DARK_RIPPLE_MS, FLOWY_AUTO_DARK_TAP_DELAY_MS, FLOWY_IDLE_DURATION_MS, FLOWY_POKE_WINDOW_MS, FLOWY_SKIT_INTERVAL_MS, FLOWY_SKIT_VISIBLE_MS, FLOWY_TRAVEL_DURATION_MS, FLOWY_WELCOME_DURATION_MS, FLOWY_WELCOME_SESSION_KEY } from "@/components/mascot/FlowyStage";
import { FlowyProvider, useFlowy } from "@/components/mascot/FlowyProvider";
import { FLOWY_SNOOZE_STORAGE_KEY } from "@/lib/mascot/flowy-state";
import { diagnosticTrees } from "@/data/trees";
import { FLOWY_RESUME_STORAGE_KEY, saveResumeProgress } from "@/lib/mascot/resume-tracker";
import { I18nProvider } from "@/lib/i18n/i18n-context";
import { changeThemeWithRipple, FLOWY_THEME_INTERACTION_EVENT, markFlowyAutoDarkDone, setFlowyThemeOptOut } from "@/lib/theme/theme-ripple";
import { THEME_AUTO_DARK_DONE_SESSION_KEY, THEME_FLOWY_OPT_OUT_STORAGE_KEY } from "@/lib/theme";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/") }));

let originalScrollYDescriptor: PropertyDescriptor | undefined;

function OpenControl() {
  const { setOpen } = useFlowy();
  return <button type="button" onClick={() => setOpen(true)}>open drawer state</button>;
}

function SafetyControl() {
  const { triggerSafetyMode } = useFlowy();
  return <button type="button" onClick={() => triggerSafetyMode(true)}>Enable safety mode</button>;
}

function Harness() {
  return (
    <FlowyProvider>
      <button type="button" data-testid="outside">Outside content</button>
      <OpenControl />
      <SafetyControl />
      <FlowyStage />
    </FlowyProvider>
  );
}

function setMedia({ desktop = false, reduced = false }: { desktop?: boolean; reduced?: boolean } = {}) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width") ? desktop : query.includes("prefers-reduced-motion") ? reduced : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList));
}

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

function renderStage(pathname = "/") {
  vi.mocked(usePathname).mockReturnValue(pathname);
  return render(<Harness />);
}

beforeEach(() => {
  originalScrollYDescriptor = Object.getOwnPropertyDescriptor(window, "scrollY");
  setMedia();
  vi.mocked(usePathname).mockReturnValue("/");
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.sessionStorage.setItem(THEME_AUTO_DARK_DONE_SESSION_KEY, "1");
  document.documentElement.setAttribute("data-theme", "light");
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  if (originalScrollYDescriptor) Object.defineProperty(window, "scrollY", originalScrollYDescriptor);
  else Reflect.deleteProperty(window, "scrollY");
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  window.sessionStorage.clear();
  window.localStorage.clear();
  document.documentElement.setAttribute("data-theme", "light");
  document.querySelectorAll("[data-theme-ripple]").forEach((node) => node.remove());
});

describe("FlowyStage", () => {
  it("shows the warm first-visit bubble once per session and respects dismissal across routes", () => {
    vi.useFakeTimers();
    const view = renderStage("/about");
    advance(0);
    expect(screen.getByTestId("flowy-welcome")).toHaveTextContent("Hi, I'm Flowy! A bit clumsy, sure—but tap me anytime you need a hand.");
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss Flowy's welcome message" }));
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
    vi.mocked(usePathname).mockReturnValue("/tools");
    view.rerender(<Harness />);
    advance(1);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
  });

  it.each(["/error-codes", "/diagnose", "/tools/quote-check"])("defers the first-visit bubble on mobile %s until a non-critical route", (route) => {
    vi.useFakeTimers();
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    const view = renderStage(route);
    advance(0);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
    expect(screen.queryByTestId("flowy-speech")).toBeNull();
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBeNull();
    advance(FLOWY_AUTO_DARK_DELAY_MS);
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-flowy-auto-dark");

    vi.mocked(usePathname).mockReturnValue("/about");
    view.rerender(<Harness />);
    advance(0);
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBe("true");
    advance(FLOWY_AUTO_DARK_DELAY_MS);
    expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-flowy-auto-dark", "squint");
  });

  it.each([
    { desktop: false, label: "mobile" },
    { desktop: true, label: "desktop" },
  ])("defers the homepage welcome bubble on $label until a quieter route", ({ desktop }) => {
    vi.useFakeTimers();
    setMedia({ desktop });
    const view = renderStage("/");
    advance(0);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
    expect(screen.queryByTestId("flowy-speech")).toBeNull();
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBeNull();

    vi.mocked(usePathname).mockReturnValue("/about");
    view.rerender(<Harness />);
    advance(0);
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBe("true");
  });

  it("does not resurrect an active welcome after visiting a deferred route", () => {
    vi.useFakeTimers();
    const view = renderStage("/about");
    advance(0);
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();

    vi.mocked(usePathname).mockReturnValue("/tools/quote-check");
    view.rerender(<Harness />);
    advance(0);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();

    vi.mocked(usePathname).mockReturnValue("/about");
    view.rerender(<Harness />);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
  });

  it("auto-dismisses the first-visit bubble after exactly 5.5 seconds", () => {
    vi.useFakeTimers();
    renderStage("/about");
    advance(0);
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();
    advance(FLOWY_WELCOME_DURATION_MS - 1);
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();
    advance(1);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
  });

  it("dismisses the welcome bubble on outside click or scroll", () => {
    vi.useFakeTimers();
    const view = renderStage("/about");
    advance(0);
    fireEvent.click(screen.getByTestId("outside"));
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();

    window.sessionStorage.clear();
    view.unmount();
    renderStage("/about");
    advance(0);
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();
    fireEvent.scroll(window);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
  });

  it("renders no stage and does not mark a welcome on emergency routes", () => {
    vi.useFakeTimers();
    renderStage("/emergency/water-leak");
    advance(10);
    expect(document.querySelector("[data-flowy-stage]")).toBeNull();
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBeNull();
  });

  it("keeps the server-rendered stage free of browser-only offline state", () => {
    const markup = renderToString(<Harness />);
    expect(markup).not.toContain("flowy-offline-badge");
    expect(markup).not.toContain("data-flowy-stage");
  });

  it("does not greet or animate when the persistent snooze preference is active", () => {
    vi.useFakeTimers();
    window.localStorage.setItem(FLOWY_SNOOZE_STORAGE_KEY, "true");
    renderStage();
    advance(FLOWY_SKIT_INTERVAL_MS + 20);
    expect(document.querySelector("[data-flowy-stage][data-flowy-snoozed='true']")).toBeInTheDocument();
    expect(screen.getByTestId("flowy-wake-chip")).toBeInTheDocument();
    expect(screen.queryByTestId("flowy-launcher")).toBeNull();
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBeNull();
  });

  it("shows a 56px, safe-area-aware wake target and restores keyboard focus after waking", () => {
    vi.useFakeTimers();
    window.localStorage.setItem(FLOWY_SNOOZE_STORAGE_KEY, "true");
    renderStage();
    advance(0);
    const stage = document.querySelector("[data-flowy-stage]");
    const wakeChip = screen.getByTestId("flowy-wake-chip");
    expect(stage).toHaveClass("end-4");
    expect(stage).toHaveStyle({ pointerEvents: "none" });
    expect(stage?.getAttribute("style")).toContain("env(safe-area-inset-bottom, 0px)");
    expect(wakeChip).toHaveClass("h-14", "w-14");
    expect(wakeChip).toHaveStyle({ pointerEvents: "auto" });
    expect(document.querySelector("[data-flowy-snoozed='true']")).toBeInTheDocument();

    fireEvent.click(wakeChip);
    const launcher = screen.getByTestId("flowy-launcher");
    expect(launcher).toHaveFocus();
    expect(window.localStorage.getItem(FLOWY_SNOOZE_STORAGE_KEY)).toBeNull();
  });

  it("keeps the mobile launcher 56px, logically docked, and safe-area spaced", () => {
    vi.useFakeTimers();
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    advance(0);
    const stage = document.querySelector("[data-flowy-stage]");
    const launcher = screen.getByTestId("flowy-launcher");
    expect(stage).toHaveClass("end-4");
    expect(stage?.className).not.toMatch(/(?:left|right)-/);
    expect(stage?.getAttribute("style")).toContain("env(safe-area-inset-bottom, 0px)");
    expect(launcher).toHaveClass("h-14", "w-14");
  });

  it("raises the mobile dock when its speech bubble—not just the launcher—collides with a page action", async () => {
    vi.useFakeTimers();
    vi.mocked(usePathname).mockReturnValue("/about");
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function getRect(this: HTMLElement) {
      if (this.dataset.testid === "flowy-launcher") {
        const style = this.parentElement?.getAttribute("style") ?? "";
        const offset = Number(style.match(/\+\s*(\d+)px\)/)?.[1] ?? 0);
        const top = 700 - offset;
        return { x: 319, y: top, left: 319, top, right: 375, bottom: top + 56, width: 56, height: 56, toJSON: () => ({}) } as DOMRect;
      }
      if (this.classList.contains("flowy-welcome")) {
        const style = this.parentElement?.getAttribute("style") ?? "";
        const offset = Number(style.match(/\+\s*(\d+)px\)/)?.[1] ?? 0);
        const top = 630 - offset;
        return { x: 160, y: top, left: 160, top, right: 375, bottom: top + 60, width: 215, height: 60, toJSON: () => ({}) } as DOMRect;
      }
      if (this.dataset.testid === "overlap-blocker") {
        return { x: 150, y: 635, left: 150, top: 635, right: 370, bottom: 660, width: 220, height: 25, toJSON: () => ({}) } as DOMRect;
      }
      return originalRect.call(this);
    });
    render(
      <FlowyProvider>
        <button type="button" data-testid="overlap-blocker">Continue diagnosis</button>
        <FlowyStage />
      </FlowyProvider>,
    );
    await act(async () => { await vi.advanceTimersByTimeAsync(20); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    const stage = document.querySelector("[data-flowy-stage]");
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();
    expect(stage?.getAttribute("style")).toContain("129px");
    expect(stage).not.toHaveAttribute("data-flowy-dock-hidden");
    expect(screen.getByTestId("flowy-launcher").style.visibility).not.toBe("hidden");
  });

  it("moves the open helper drawer clear of a fixed page action", async () => {
    vi.useFakeTimers();
    vi.mocked(usePathname).mockReturnValue("/about");
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function getRect(this: HTMLElement) {
      const style = this.parentElement?.getAttribute("style") ?? "";
      const offset = Number(style.match(/\+\s*(\d+)px\)/)?.[1] ?? 0);
      if (this.dataset.testid === "flowy-launcher") {
        const top = 700 - offset;
        return { x: 319, y: top, left: 319, top, right: 375, bottom: top + 56, width: 56, height: 56, toJSON: () => ({}) } as DOMRect;
      }
      if (this.dataset.testid === "flowy-helper-drawer") {
        const top = 430 - offset;
        return { x: 100, y: top, left: 100, top, right: 375, bottom: top + 220, width: 275, height: 220, toJSON: () => ({}) } as DOMRect;
      }
      if (this.dataset.testid === "outside") {
        return { x: 120, y: 500, left: 120, top: 500, right: 370, bottom: 550, width: 250, height: 50, toJSON: () => ({}) } as DOMRect;
      }
      return originalRect.call(this);
    });
    renderStage("/about");
    screen.getByTestId("outside").style.position = "fixed";
    await act(async () => { await vi.advanceTimersByTimeAsync(20); });
    fireEvent.click(screen.getByRole("button", { name: "open drawer state" }));
    const drawer = screen.getByTestId("flowy-helper-drawer");
    await act(async () => { await vi.advanceTimersByTimeAsync(20); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });

    const stage = document.querySelector("[data-flowy-stage]");
    const drawerRect = drawer.getBoundingClientRect();
    const blockerRect = screen.getByTestId("outside").getBoundingClientRect();
    expect(stage?.getAttribute("style")).toMatch(/\+\s*\d+px\)/);
    expect(drawerRect.bottom <= blockerRect.top || drawerRect.top >= blockerRect.bottom).toBe(true);
    expect(stage).not.toHaveAttribute("data-flowy-dock-hidden");
  });

  it("moves the mobile dock clear of form controls such as selects and text inputs", async () => {
    vi.useFakeTimers();
    vi.mocked(usePathname).mockReturnValue("/about");
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function getRect(this: HTMLElement) {
      if (this.dataset.testid === "flowy-launcher") {
        const style = this.parentElement?.getAttribute("style") ?? "";
        const offset = Number(style.match(/\+\s*(\d+)px\)/)?.[1] ?? 0);
        const top = 700 - offset;
        return { x: 319, y: top, left: 319, top, right: 375, bottom: top + 56, width: 56, height: 56, toJSON: () => ({}) } as DOMRect;
      }
      if (this.classList.contains("flowy-welcome")) {
        const style = this.parentElement?.getAttribute("style") ?? "";
        const offset = Number(style.match(/\+\s*(\d+)px\)/)?.[1] ?? 0);
        const top = 630 - offset;
        return { x: 160, y: top, left: 160, top, right: 375, bottom: top + 60, width: 215, height: 60, toJSON: () => ({}) } as DOMRect;
      }
      if (this.dataset.testid === "form-control-blocker") {
        return { x: 40, y: 635, left: 40, top: 635, right: 350, bottom: 660, width: 310, height: 25, toJSON: () => ({}) } as DOMRect;
      }
      return originalRect.call(this);
    });
    render(
      <FlowyProvider>
        <select data-testid="form-control-blocker"><option>Choose a brand</option></select>
        <FlowyStage />
      </FlowyProvider>,
    );
    await act(async () => { await vi.advanceTimersByTimeAsync(20); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });

    expect(document.querySelector("[data-flowy-stage]")?.getAttribute("style")).toContain("129px");
    expect(screen.getByTestId("flowy-welcome")).not.toHaveStyle({ visibility: "hidden" });
  });

  it.each(["ar", "fa"] as const)("uses logical bottom-left docking for %s RTL without changing the touch target", async (locale) => {
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    render(<I18nProvider initialLocale={locale}><Harness /></I18nProvider>);
    await waitFor(() => expect(document.documentElement).toHaveAttribute("dir", "rtl"));
    const stage = document.querySelector("[data-flowy-stage]");
    expect(stage).toHaveClass("end-4");
    expect(stage?.className).not.toMatch(/(?:left|right)-/);
    expect(screen.getByTestId("flowy-launcher")).toHaveClass("h-14", "w-14");
  });

  it("cycles through all five localized pointer-transparent desktop skits on desktop routes", () => {
    vi.useFakeTimers();
    setMedia({ desktop: true });
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage("/about");
    const stage = document.querySelector("[data-flowy-stage]");
    expect(stage).toHaveStyle({ pointerEvents: "none" });
    const expected = [
      ["fridge", "Oops... meant to do that!"],
      ["spark", "Got you—oh, there you go!"],
      ["oil", "A little tune-up break."],
      ["music", "This is my favorite beat!"],
      ["wrench", "Wrench juggling—no problem!"],
    ] as const;
    for (let index = 0; index < expected.length; index += 1) {
      if (index === 0) advance(FLOWY_SKIT_INTERVAL_MS);
      else {
        fireEvent.pointerMove(window);
        advance(FLOWY_SKIT_INTERVAL_MS - FLOWY_SKIT_VISIBLE_MS);
      }
      const [kind, quip] = expected[index];
      const skit = document.querySelector(`[data-skit="${kind}"]`);
      expect(skit).toBeInTheDocument();
      expect(skit).toHaveStyle({ pointerEvents: "none" });
      const speech = screen.getByTestId("flowy-speech");
      expect(speech).toHaveTextContent(quip);
      expect(speech).not.toHaveAttribute("role", "status");
      expect(speech).not.toHaveAttribute("aria-live");
      advance(FLOWY_SKIT_VISIBLE_MS);
      expect(document.querySelector("[data-skit]")).toBeNull();
    }
  });

  it("keeps wide skits off mobile, reduced-motion, and emergency routes", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    const mobileView = renderStage("/");
    advance(FLOWY_SKIT_INTERVAL_MS + 10);
    expect(document.querySelector("[data-skit]")).toBeNull();

    mobileView.unmount();
    setMedia({ desktop: true });
    const emergencyView = renderStage("/emergency");
    advance(FLOWY_SKIT_INTERVAL_MS + 10);
    expect(document.querySelector("[data-skit]")).toBeNull();
    emergencyView.unmount();
  });

  it("reacts to fast scrolling with jetpack takeoff and landing, and clears timers on unmount", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    const view = renderStage();

    advance(20);
    Object.defineProperty(window, "scrollY", { configurable: true, value: 120 });
    fireEvent.scroll(window);
    expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-flowy-scroll", "jetpack");
    expect(screen.getByTestId("flowy-speech")).toHaveTextContent("Wheee! Fast scrolling!");
    expect(screen.getByTestId("flowy-speech")).not.toHaveAttribute("aria-live");

    advance(160);
    expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-flowy-scroll", "landing");
    advance(300);
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-flowy-scroll");

    view.unmount();
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    const cleanupView = renderStage();
    advance(20);
    Object.defineProperty(window, "scrollY", { configurable: true, value: 120 });
    fireEvent.scroll(window);
    expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-flowy-scroll", "jetpack");
    cleanupView.unmount();
    advance(500);
    expect(document.querySelector("[data-flowy-stage]")).toBeNull();

    setMedia({ reduced: true });
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    const reducedView = renderStage();
    advance(20);
    Object.defineProperty(window, "scrollY", { configurable: true, value: 120 });
    fireEvent.scroll(window);
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-flowy-scroll");
    reducedView.unmount();
  });

  it("raises the offline flashlight badge and restores Flowy when connectivity returns", () => {
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    const badge = screen.getByTestId("flowy-offline-badge");
    expect(badge).toHaveAttribute("role", "status");
    expect(badge).toHaveTextContent("No signal? No problem—I work offline!");
    expect(badge).toHaveAttribute("data-testid", "flowy-offline-badge");
    expect(badge).toHaveStyle({ pointerEvents: "none" });
    expect(screen.getByTestId("flowy-launcher").querySelector("svg")).toHaveAttribute("data-prop", "flashlight");
    expect(document.querySelector("[data-flowy-stage]")).toHaveStyle({ pointerEvents: "none" });
    expect(screen.getByTestId("flowy-launcher")).toHaveStyle({ pointerEvents: "auto" });

    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    act(() => window.dispatchEvent(new Event("online")));
    expect(screen.queryByTestId("flowy-offline-badge")).toBeNull();
    expect(screen.getByTestId("flowy-launcher").querySelector("svg")).toHaveAttribute("data-prop", "sunglasses");
  });

  it("removes both connectivity listeners when the stage unmounts", () => {
    const addListener = vi.spyOn(window, "addEventListener");
    const removeListener = vi.spyOn(window, "removeEventListener");
    const view = renderStage();
    const connectionEvents = new Set(["online", "offline"]);
    const added = addListener.mock.calls.filter(([eventName]) => connectionEvents.has(eventName));
    expect(added.map(([eventName]) => eventName).sort()).toEqual(["offline", "online"]);

    view.unmount();
    for (const [eventName, handler] of added) {
      expect(removeListener.mock.calls.some(([removedEvent, removedHandler]) => (
        removedEvent === eventName && removedHandler === handler
      ))).toBe(true);
    }
  });

  it("sits sleepy after 45 seconds of inactivity and wakes on the next user activity", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    advance(FLOWY_IDLE_DURATION_MS - 1);
    expect(document.querySelector('[data-sleepy="true"]')).toBeNull();
    advance(1);
    expect(document.querySelector('[data-sleepy="true"]')).toBeInTheDocument();
    expect(screen.getByText("Zzz")).toBeInTheDocument();
    expect(document.querySelector(".flowy-face-sleepy")).toBeInTheDocument();
    fireEvent.pointerMove(window);
    expect(document.querySelector('[data-sleepy="false"]')).toBeInTheDocument();
    expect(document.querySelector("svg.flowy-character")).toHaveAttribute("data-mood", "surprised");
  });

  it("resets the inactivity timer when the user interacts before the idle threshold", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    advance(FLOWY_IDLE_DURATION_MS - 5000);
    fireEvent.keyDown(window, { key: "Tab" });
    advance(FLOWY_IDLE_DURATION_MS - 1);
    expect(document.querySelector('[data-sleepy="true"]')).toBeNull();
  });

  it("suspends nap timing under reduced motion and while the document is hidden", () => {
    vi.useFakeTimers();
    setMedia({ reduced: true });
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    advance(FLOWY_IDLE_DURATION_MS + 1);
    expect(document.querySelector('[data-sleepy="true"]')).toBeNull();

    cleanup();
    setMedia();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    renderStage();
    advance(FLOWY_IDLE_DURATION_MS + 1);
    expect(document.querySelector('[data-sleepy="true"]')).toBeNull();
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    advance(FLOWY_IDLE_DURATION_MS);
    expect(document.querySelector('[data-sleepy="true"]')).toBeInTheDocument();
  });

  it("cycles through hop, glide, and warp route arrivals in 450ms", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    const view = renderStage("/");
    for (const [destination, expected] of [["/tools", "hop"], ["/about", "glide"], ["/brands", "warp"]] as const) {
      vi.mocked(usePathname).mockReturnValue(destination);
      view.rerender(<Harness />);
      advance(0);
      expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-travel", expected);
      advance(FLOWY_TRAVEL_DURATION_MS);
      expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-travel");
    }
  });

  it("suppresses skits and route travel when reduced motion is preferred", () => {
    vi.useFakeTimers();
    setMedia({ desktop: true, reduced: true });
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    const view = renderStage("/");
    vi.mocked(usePathname).mockReturnValue("/tools");
    view.rerender(<Harness />);
    advance(FLOWY_SKIT_INTERVAL_MS + FLOWY_TRAVEL_DURATION_MS + 10);
    expect(document.querySelector("[data-skit]")).toBeNull();
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-travel");
  });

  it("triggers the dizzy gag on five taps within 2.5 seconds, but not across an expired window", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    const launcher = screen.getByRole("button", { name: "Flowy, appliance repair helper" });
    for (let tap = 0; tap < 3; tap += 1) fireEvent.click(launcher);
    advance(FLOWY_POKE_WINDOW_MS + 1);
    fireEvent.click(launcher);
    fireEvent.click(launcher);
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "happy");
    advance(FLOWY_POKE_WINDOW_MS + 1);
    for (let tap = 0; tap < 5; tap += 1) fireEvent.click(launcher);
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "dizzy");
    expect(screen.getByText("Whoa, dizzy! Let's fix an appliance instead.")).toBeInTheDocument();
  });

  it("keeps the launcher keyboard-focusable and lights its face on pointer hover", () => {
    renderStage();
    const launcher = screen.getByRole("button", { name: "Flowy, appliance repair helper" });
    launcher.focus();
    expect(document.activeElement).toBe(launcher);
    fireEvent.pointerEnter(launcher);
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "happy");
  });

  it("opens an accessible, thumb-friendly, pointer-enabled drawer and closes on Escape with focus restored", () => {
    const view = renderStage();
    const launcher = screen.getByRole("button", { name: "Flowy, appliance repair helper" });
    fireEvent.click(launcher);

    const drawer = screen.getByRole("dialog", { name: "Flowy Helper" });
    expect(drawer).toHaveAttribute("aria-modal", "false");
    expect(drawer).toHaveStyle({ pointerEvents: "auto" });
    expect(drawer).toHaveClass("end-0", "w-[min(23rem,calc(100vw-2rem))]");
    expect(screen.getByRole("textbox", { name: "Appliance code or symptom" })).toHaveFocus();
    expect(launcher).toHaveAttribute("aria-expanded", "true");
    expect(document.querySelector("[data-flowy-stage]")).toHaveStyle({ pointerEvents: "none" });

    fireEvent.keyDown(drawer, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Flowy Helper" })).toBeNull();
    expect(launcher).toHaveAttribute("aria-expanded", "false");
    expect(launcher).toHaveFocus();

    fireEvent.click(launcher);
    vi.mocked(usePathname).mockReturnValue("/tools");
    view.rerender(<Harness />);
    expect(screen.queryByRole("dialog", { name: "Flowy Helper" })).toBeNull();
  });

  it("moves keyboard focus to the persistent wake chip when the drawer is minimized", () => {
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    fireEvent.click(screen.getByTestId("flowy-launcher"));
    fireEvent.click(screen.getByRole("button", { name: "Rest Flowy" }));
    expect(screen.getByTestId("flowy-wake-chip")).toHaveFocus();
    expect(screen.queryByRole("dialog", { name: "Flowy Helper" })).toBeNull();
  });

  it("shows a subtle launcher dot and a resume card for a saved registered tree", () => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === "lg-washer-ue");
    if (!tree) throw new Error("LG tree missing");
    const firstNode = tree.nodes[tree.startNodeId];
    if (firstNode.type !== "question") throw new Error("unexpected start");
    const option = firstNode.options.find((candidate) => tree.nodes[candidate.nextNodeId]?.type === "question");
    if (!option) throw new Error("expected an unfinished question branch");
    expect(saveResumeProgress(tree, [firstNode.id, option.nextNodeId], [{
      nodeId: firstNode.id,
      title: firstNode.title,
      prompt: firstNode.prompt,
      answer: option.label,
    }], [])).toBe(true);

    renderStage();
    expect(screen.getByTestId("flowy-resume-indicator")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("flowy-launcher"));
    expect(screen.getByTestId("flowy-resume-card")).toHaveTextContent("Resume your LG");
    const resumeLink = screen.getByRole("link", { name: "Resume diagnosis" });
    expect(resumeLink).toHaveAttribute("href", `/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}?resume=1`);
    expect(resumeLink).toHaveClass("bg-action", "hover:bg-action-hover");
  });

  it("hides the resume indicator and card when a saved route no longer matches its diagnostic graph", () => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === "lg-washer-ue");
    if (!tree) throw new Error("LG tree missing");
    const progress = tree.nodes[tree.startNodeId];
    if (progress.type !== "question") throw new Error("unexpected start");
    const option = progress.options.find((candidate) => tree.nodes[candidate.nextNodeId]?.type === "question");
    if (!option) throw new Error("expected an unfinished question branch");
    expect(saveResumeProgress(tree, [progress.id, option.nextNodeId], [{
      nodeId: progress.id,
      title: progress.title,
      prompt: progress.prompt,
      answer: option.label,
    }], [])).toBe(true);
    const stored = JSON.parse(window.localStorage.getItem(FLOWY_RESUME_STORAGE_KEY) ?? "null") as Record<string, unknown>;
    stored.history = [progress.id, "invented-node"];
    window.localStorage.setItem(FLOWY_RESUME_STORAGE_KEY, JSON.stringify(stored));

    renderStage();
    expect(screen.queryByTestId("flowy-resume-indicator")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("flowy-launcher"));
    expect(screen.queryByTestId("flowy-resume-card")).not.toBeInTheDocument();
  });

  it("does not render the drawer on emergency routes, even if the open state was requested", () => {
    vi.mocked(usePathname).mockReturnValue("/emergency");
    render(<FlowyProvider><OpenControl /><FlowyStage /></FlowyProvider>);
    fireEvent.click(screen.getByRole("button", { name: "open drawer state" }));
    expect(document.querySelector("[data-flowy-stage]")).toBeNull();
    expect(screen.queryByRole("dialog", { name: "Flowy Helper" })).toBeNull();
  });

  it("runs the fresh-session auto-dark skit at 4s, flies to the theme control, and finishes the ripple/relief sequence", () => {
    vi.useFakeTimers();
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    renderStage("/about");
    advance(0);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss Flowy's welcome message" }));
    advance(FLOWY_AUTO_DARK_DELAY_MS - 1);
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-flowy-auto-dark");

    advance(1);
    expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-flowy-auto-dark", "squint");
    expect(document.querySelector(".flowy-character")).toHaveAttribute("data-mood", "squint_blinded");
    advance(FLOWY_AUTO_DARK_FLIGHT_DELAY_MS);
    expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-flowy-auto-dark", "flight");
    expect(screen.getByTestId("flowy-launcher")).toHaveAttribute("data-flowy-theme-flight", "true");
    advance(FLOWY_AUTO_DARK_TAP_DELAY_MS);
    expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-flowy-auto-dark", "tap");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.sessionStorage.getItem(THEME_AUTO_DARK_DONE_SESSION_KEY)).toBe("1");
    advance(FLOWY_AUTO_DARK_RIPPLE_MS);
    expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-flowy-auto-dark", "return");
    expect(screen.getByTestId("flowy-speech")).toHaveTextContent(/Much better!/);
    advance(FLOWY_AUTO_DARK_RIPPLE_MS);
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-flowy-auto-dark");
  });

  it("cancels the countdown after any manual theme interaction and never retries in that session", () => {
    vi.useFakeTimers();
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    renderStage();
    advance(2_000);
    act(() => window.dispatchEvent(new Event(FLOWY_THEME_INTERACTION_EVENT)));
    expect(window.sessionStorage.getItem(THEME_AUTO_DARK_DONE_SESSION_KEY)).toBe("1");
    advance(FLOWY_AUTO_DARK_DELAY_MS + FLOWY_AUTO_DARK_FLIGHT_DELAY_MS + FLOWY_AUTO_DARK_TAP_DELAY_MS);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-flowy-auto-dark");
  });

  it("permanently skips the auto-dark skit when theme opt-out is stored or checked during its countdown", () => {
    vi.useFakeTimers();
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    window.localStorage.setItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY, "1");
    const initial = renderStage();
    advance(FLOWY_AUTO_DARK_DELAY_MS + 1_000);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-flowy-auto-dark");
    initial.unmount();

    window.localStorage.removeItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY);
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    const view = renderStage();
    advance(2_000);
    setFlowyThemeOptOut(true);
    expect(window.localStorage.getItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY)).toBe("1");
    expect(window.sessionStorage.getItem(THEME_AUTO_DARK_DONE_SESSION_KEY)).toBe("1");
    advance(FLOWY_AUTO_DARK_DELAY_MS + FLOWY_AUTO_DARK_FLIGHT_DELAY_MS + FLOWY_AUTO_DARK_TAP_DELAY_MS);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-flowy-auto-dark");
    view.unmount();

    window.localStorage.removeItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY);
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    const crossTab = renderStage();
    advance(2_000);
    window.localStorage.setItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY, "1");
    act(() => window.dispatchEvent(new StorageEvent("storage", {
      key: THEME_FLOWY_OPT_OUT_STORAGE_KEY,
      oldValue: null,
      newValue: "1",
      storageArea: window.localStorage,
    })));
    expect(window.sessionStorage.getItem(THEME_AUTO_DARK_DONE_SESSION_KEY)).toBe("1");
    advance(FLOWY_AUTO_DARK_DELAY_MS + FLOWY_AUTO_DARK_FLIGHT_DELAY_MS + FLOWY_AUTO_DARK_TAP_DELAY_MS);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-flowy-auto-dark");
    crossTab.unmount();
  });

  it("marks the session complete and does not run the skit in emergency, snoozed, safety, or reduced-motion states", () => {
    vi.useFakeTimers();
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    renderStage("/emergency");
    advance(0);
    expect(window.sessionStorage.getItem(THEME_AUTO_DARK_DONE_SESSION_KEY)).toBe("1");
    expect(document.querySelector("[data-flowy-stage]")).toBeNull();

    cleanup();
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    window.localStorage.setItem(FLOWY_SNOOZE_STORAGE_KEY, "true");
    renderStage();
    advance(FLOWY_AUTO_DARK_DELAY_MS + 100);
    expect(window.sessionStorage.getItem(THEME_AUTO_DARK_DONE_SESSION_KEY)).toBe("1");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");

    cleanup();
    window.localStorage.clear();
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    setMedia({ reduced: true });
    renderStage();
    advance(FLOWY_AUTO_DARK_DELAY_MS + 100);
    expect(window.sessionStorage.getItem(THEME_AUTO_DARK_DONE_SESSION_KEY)).toBe("1");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");

    cleanup();
    setMedia();
    window.sessionStorage.removeItem(THEME_AUTO_DARK_DONE_SESSION_KEY);
    const view = renderStage();
    advance(0);
    fireEvent.click(screen.getByRole("button", { name: "Enable safety mode" }));
    advance(FLOWY_AUTO_DARK_DELAY_MS + 100);
    expect(window.sessionStorage.getItem(THEME_AUTO_DARK_DONE_SESSION_KEY)).toBe("1");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    view.unmount();
  });

  it("reacts to manual Dark-to-Light changes with sunglasses and a single-session quip", () => {
    vi.useFakeTimers();
    markFlowyAutoDarkDone();
    document.documentElement.setAttribute("data-theme", "dark");
    renderStage("/about");
    advance(0);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss Flowy's welcome message" }));
    expect(window.sessionStorage.getItem("faultflow_session_flowy_sunglasses_done")).toBeNull();
    act(() => changeThemeWithRipple("light", "manual"));
    const character = document.querySelector(".flowy-launcher-character");
    expect(character).toHaveAttribute("data-mood", "cool_sunglasses");
    expect(character).toHaveAttribute("data-prop", "sunglasses");
    expect(window.sessionStorage.getItem("faultflow_session_flowy_sunglasses_done")).toBe("1");
    expect(screen.getByTestId("flowy-speech")).toHaveTextContent("Got it, sunglasses on!");
  });
});
