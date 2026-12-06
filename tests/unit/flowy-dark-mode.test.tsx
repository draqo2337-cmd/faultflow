import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { changeThemeWithRipple, getThemeRippleGeometry, signalFlowyThemeInteraction, THEME_RIPPLE_DURATION_MS } from "@/lib/theme/theme-ripple";
import { THEME_STORAGE_KEY } from "@/lib/theme";

const nativeViewTransitionDescriptor = Object.getOwnPropertyDescriptor(document, "startViewTransition");

function setMedia({ reduced = false, systemDark = false }: { reduced?: boolean; systemDark?: boolean } = {}) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduced : query.includes("prefers-color-scheme") ? systemDark : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList));
}

function chooseTheme(label: "Light" | "Dark" | "System") {
  fireEvent.click(screen.getByRole("button", { name: /Colour theme:/i }));
  fireEvent.click(screen.getByRole("menuitemradio", { name: label }));
}

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

beforeEach(() => {
  setMedia();
  window.localStorage.clear();
  document.documentElement.setAttribute("data-theme", "light");
  document.documentElement.style.removeProperty("--theme-ripple-x");
  document.documentElement.style.removeProperty("--theme-ripple-y");
  document.documentElement.style.removeProperty("--theme-ripple-max");
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (nativeViewTransitionDescriptor) {
    Object.defineProperty(document, "startViewTransition", nativeViewTransitionDescriptor);
  } else {
    Reflect.deleteProperty(document, "startViewTransition");
  }
  document.querySelectorAll("[data-theme-ripple]").forEach((node) => node.remove());
  window.localStorage.clear();
  document.documentElement.setAttribute("data-theme", "light");
});

describe("theme ripple transitions", () => {
  it("computes the exact corner-covering radius and safely clamps invalid coordinates", () => {
    expect(getThemeRippleGeometry({ x: 0, y: 0 }, 100, 200)).toEqual({ x: 0, y: 0, radius: Math.hypot(100, 200) });
    expect(getThemeRippleGeometry({ x: 500, y: -8 }, 100, 200)).toEqual({ x: 100, y: 0, radius: Math.hypot(100, 200) });
    expect(getThemeRippleGeometry({ x: Number.NaN, y: Number.POSITIVE_INFINITY }, 100, 200)).toEqual({
      x: 50, y: 100, radius: Math.hypot(50, 100),
    });
  });

  it("uses the native View Transitions API and applies the theme inside its update callback", () => {
    const startViewTransition = vi.fn((update: () => void) => {
      update();
      return { finished: Promise.resolve() };
    });
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: startViewTransition,
    });

    expect(changeThemeWithRipple("dark", "manual", { x: 40, y: 60 })).toBe("view-transition");
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.style.getPropertyValue("--theme-ripple-x")).toBe("40px");
  });

  it("uses a decorative, pointer-transparent radial fallback and removes it after 450ms", () => {
    vi.useFakeTimers();
    expect(changeThemeWithRipple("dark", "manual", { x: 10, y: 20 })).toBe("fallback");
    const ripple = document.querySelector<HTMLElement>("[data-theme-ripple]");
    expect(ripple).toHaveAttribute("aria-hidden", "true");
    expect(ripple).toHaveAttribute("data-theme-ripple", "dark");
    expect(ripple).toHaveStyle({ pointerEvents: "none" });
    expect(ripple?.style.getPropertyValue("--theme-ripple-x")).toBe("10px");
    expect(ripple?.style.getPropertyValue("--theme-ripple-old-color")).toBe("#ffffff");
    expect(ripple?.style.getPropertyValue("--theme-ripple-edge-color")).toContain("34 211 238");
    expect(Number.parseFloat(ripple?.style.getPropertyValue("--theme-ripple-max") ?? "0")).toBeGreaterThan(100);
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");

    advance(THEME_RIPPLE_DURATION_MS - 1);
    expect(document.querySelector("[data-theme-ripple]")).toBeInTheDocument();
    advance(1);
    expect(document.querySelector("[data-theme-ripple]")).toBeNull();
  });

  it("uses a warm luminous ripple from the real header toggle when switching to Light", () => {
    vi.useFakeTimers();
    render(<ThemeToggle />);
    chooseTheme("Dark");
    advance(THEME_RIPPLE_DURATION_MS);
    chooseTheme("Light");
    const ripple = document.querySelector<HTMLElement>("[data-theme-ripple]");
    expect(ripple).toHaveAttribute("data-theme-ripple", "light");
    expect(ripple?.style.getPropertyValue("--theme-ripple-old-color")).toBe("#0b1220");
    expect(ripple?.style.getPropertyValue("--theme-ripple-edge-color")).toContain("255 247 210");
    expect(screen.getByRole("button", { name: /Colour theme: light/i })).toHaveAttribute("data-flowy-theme-toggle", "true");
  });

  it("resolves System according to the operating-system preference", () => {
    setMedia({ systemDark: true });
    document.documentElement.setAttribute("data-theme", "light");
    expect(changeThemeWithRipple("system", "manual")).toBe("fallback");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("system");
  });

  it("skips animation under reduced motion while still changing and persisting the theme", () => {
    setMedia({ reduced: true });
    expect(changeThemeWithRipple("dark", "manual")).toBe("instant");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.querySelector("[data-theme-ripple]")).toBeNull();
  });

  it("publishes manual-toggle intent so an active auto-dark sequence can cancel", () => {
    const listener = vi.fn();
    window.addEventListener("faultflow:flowy-theme-interaction", listener);
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: /Colour theme:/i }));
    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener("faultflow:flowy-theme-interaction", listener);
    signalFlowyThemeInteraction();
    expect(listener).toHaveBeenCalledOnce();
  });
});
