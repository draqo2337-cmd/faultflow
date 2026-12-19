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
export const THEME_FLOWY_OPT_OUT_STORAGE_KEY = "faultflow_flowy_no_theme_touch";
export const THEME_AUTO_DARK_DONE_SESSION_KEY = "faultflow_session_auto_dark_done";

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

export function getResolvedThemeSnapshot(): ResolvedTheme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute(THEME_ATTRIBUTE) === "dark" ? "dark" : "light";
}

export function getResolvedThemeServerSnapshot(): ResolvedTheme {
  return "light";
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
var k=${JSON.stringify(THEME_STORAGE_KEY)},o=${JSON.stringify(THEME_FLOWY_OPT_OUT_STORAGE_KEY)},s=${JSON.stringify(THEME_AUTO_DARK_DONE_SESSION_KEY)},m=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null,rm=window.matchMedia?window.matchMedia("(prefers-reduced-motion: reduce)"):null,d=document.documentElement;
function local(key){try{return window.localStorage.getItem(key);}catch(e){return null;}}
function session(key){try{return window.sessionStorage.getItem(key);}catch(e){return null;}}
function apply(){var p=local(k),systemDark=!!(m&&m.matches),hasExplicit=p==="light"||p==="dark",r=p==="dark"||(p!=="light"&&systemDark)?"dark":"light";var path=location.pathname,e=path==="/emergency"||path.indexOf("/emergency/")===0;var noMotion=!!(rm&&rm.matches),snoozed=local("faultflow_flowy_snoozed")==="true";if(!hasExplicit&&!systemDark&&local(o)!=="1"&&session(s)!=="1"&&!e&&!noMotion&&!snoozed)r="light";d.setAttribute("data-theme",r);d.style.colorScheme=r;}
apply();
if(m&&m.addEventListener){m.addEventListener("change",apply);}
window.addEventListener("storage",function(e){if(e.key===k||e.key===null)apply();});
}catch(e){}})();`;
