import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getThemeSnapshot,
  readStoredPreference,
  resolveTheme,
  setThemePreference,
  subscribeToTheme,
  THEME_SCRIPT,
  THEME_STORAGE_KEY,
} from "@/lib/theme";

afterEach(() => {
  document.documentElement.removeAttribute("data-theme");
  window.localStorage.clear();
});

describe("theme preferences", () => {
  it("resolves system preference against the OS setting", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("defaults to system and ignores invalid stored values", () => {
    expect(readStoredPreference()).toBe("system");
    window.localStorage.setItem(THEME_STORAGE_KEY, "neon");
    expect(readStoredPreference()).toBe("system");
  });

  it("persists a preference and applies the resolved theme to the document", () => {
    setThemePreference("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(getThemeSnapshot()).toBe("dark");
  });

  it("notifies subscribers when the preference changes", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToTheme(listener);
    setThemePreference("light");
    expect(listener).toHaveBeenCalled();
    unsubscribe();
    setThemePreference("dark");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("ships a pre-paint script that sets data-theme without a network request", () => {
    expect(THEME_SCRIPT).toContain(THEME_STORAGE_KEY);
    expect(THEME_SCRIPT).toContain("prefers-color-scheme: dark");
    expect(THEME_SCRIPT).toContain('setAttribute("data-theme"');
  });
});
