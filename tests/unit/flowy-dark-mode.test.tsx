import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePathname } from "next/navigation";
import { FlowyDarkModeOverlay } from "@/components/mascot/FlowyDarkModeOverlay";
import { FlowyProvider, useFlowy } from "@/components/mascot/FlowyProvider";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { FLOWY_SNOOZE_STORAGE_KEY } from "@/lib/mascot/flowy-state";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/") }));

function SnoozeControl() {
  const { toggleSnooze } = useFlowy();
  return <button type="button" onClick={toggleSnooze}>Snooze Flowy</button>;
}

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

function renderThemeControls() {
  return render(
    <FlowyProvider>
      <ThemeToggle />
      <FlowyDarkModeOverlay />
      <SnoozeControl />
    </FlowyProvider>,
  );
}

function chooseTheme(label: "Light" | "Dark" | "System") {
  fireEvent.click(screen.getByRole("button", { name: /Colour theme:/i }));
  fireEvent.click(screen.getByRole("menuitemradio", { name: label }));
}

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

beforeEach(() => {
  vi.mocked(usePathname).mockReturnValue("/");
  setMedia();
  window.localStorage.clear();
  document.documentElement.setAttribute("data-theme", "light");
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  document.documentElement.setAttribute("data-theme", "light");
});

describe("Flowy dark-mode reveal", () => {
  it("runs only for a resolved Light-to-Dark choice and unmounts at 750ms", () => {
    vi.useFakeTimers();
    renderThemeControls();
    chooseTheme("Dark");
    const overlay = screen.getByTestId("flowy-dark-mode-overlay");
    expect(overlay).toHaveAttribute("data-duration-ms", "750");
    expect(overlay).toHaveAttribute("aria-hidden", "true");
    expect(overlay).toHaveStyle({ pointerEvents: "none" });
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");

    advance(749);
    expect(screen.getByTestId("flowy-dark-mode-overlay")).toBeInTheDocument();
    advance(1);
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();

    chooseTheme("Light");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();
  });

  it("cancels a reveal immediately when the user switches back to Light", () => {
    vi.useFakeTimers();
    renderThemeControls();
    chooseTheme("Dark");
    advance(200);
    expect(screen.getByTestId("flowy-dark-mode-overlay")).toBeInTheDocument();

    chooseTheme("Light");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();
    advance(1000);
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();
  });

  it("cancels an in-progress reveal when Flowy is snoozed", () => {
    vi.useFakeTimers();
    renderThemeControls();
    chooseTheme("Dark");
    expect(screen.getByTestId("flowy-dark-mode-overlay")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Snooze Flowy" }));
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();
    expect(window.localStorage.getItem(FLOWY_SNOOZE_STORAGE_KEY)).toBe("true");
  });

  it("reveals dark mode when System resolves from the current Light theme to Dark", () => {
    setMedia({ systemDark: true });
    renderThemeControls();
    chooseTheme("System");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(screen.getByTestId("flowy-dark-mode-overlay")).toBeInTheDocument();
  });

  it("does not replay inside the three-second cooldown, then permits the next reveal", () => {
    vi.useFakeTimers();
    renderThemeControls();
    chooseTheme("Dark");
    expect(screen.getByTestId("flowy-dark-mode-overlay")).toBeInTheDocument();
    advance(750);
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();

    chooseTheme("Light");
    chooseTheme("Dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();

    chooseTheme("Light");
    advance(2250);
    chooseTheme("Dark");
    expect(screen.getByTestId("flowy-dark-mode-overlay")).toBeInTheDocument();
  });

  it("uses an immediate normal theme change when reduced motion or snooze is active", () => {
    setMedia({ reduced: true });
    const reducedView = renderThemeControls();
    chooseTheme("Dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();
    reducedView.unmount();

    vi.unstubAllGlobals();
    setMedia();
    window.localStorage.setItem(FLOWY_SNOOZE_STORAGE_KEY, "true");
    document.documentElement.setAttribute("data-theme", "light");
    renderThemeControls();
    chooseTheme("Dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();
  });

  it("never renders the cinematic overlay on emergency routes", () => {
    vi.mocked(usePathname).mockReturnValue("/emergency/water-leak");
    renderThemeControls();
    chooseTheme("Dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(screen.queryByTestId("flowy-dark-mode-overlay")).toBeNull();
  });
});
