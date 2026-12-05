/**
 * Theme preference store (light / dark / follow system).
 *
 * The resolved theme is written to `<html data-theme="…">` by an inline script
 * in the root layout before first paint, so there is no flash of the wrong
 * palette. React reads the *preference* through useSyncExternalStore, which
 * keeps the server snapshot ("system") and the hydrated client snapshot in
 * sync without hydration mismatches.
 */

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "faultflow:theme";
export const THEME_ATTRIBUTE = "data-theme";

export const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "system") return systemPrefersDark ? "dark" : "light";
  return preference;
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

export function applyResolvedTheme(resolved: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute(THEME_ATTRIBUTE, resolved);
  root.style.colorScheme = resolved;
}

/* ── External store (localStorage + system colour scheme) ─────────────── */

const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function subscribeToTheme(listener: () => void): () => void {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      applyResolvedTheme(resolveTheme(readStoredPreference(), getSystemPrefersDark()));
      listener();
    }
  };
  const media = typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
  const onMediaChange = () => {
    if (readStoredPreference() === "system") {
      applyResolvedTheme(resolveTheme("system", getSystemPrefersDark()));
    }
    listener();
  };

  window.addEventListener("storage", onStorage);
  media?.addEventListener("change", onMediaChange);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    media?.removeEventListener("change", onMediaChange);
  };
}

export function getThemeSnapshot(): ThemePreference {
  return readStoredPreference();
}

export function getThemeServerSnapshot(): ThemePreference {
  return "system";
}

export function setThemePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Private mode / storage disabled: apply for this page only.
  }
  applyResolvedTheme(resolveTheme(preference, getSystemPrefersDark()));
  notify();
}

/**
 * Runs synchronously in <head> before first paint. It also follows live OS
 * colour-scheme changes and cross-tab preference changes.
 */
export const THEME_SCRIPT = `(function(){try{
var k=${JSON.stringify(THEME_STORAGE_KEY)},m=window.matchMedia("(prefers-color-scheme: dark)"),d=document.documentElement;
function apply(){var p=localStorage.getItem(k);var r=p==="dark"||(p!=="light"&&m.matches)?"dark":"light";d.setAttribute("data-theme",r);d.style.colorScheme=r;}
apply();
if(m.addEventListener){m.addEventListener("change",apply);}
window.addEventListener("storage",function(e){if(e.key===k||e.key===null)apply();});
}catch(e){}})();`;
