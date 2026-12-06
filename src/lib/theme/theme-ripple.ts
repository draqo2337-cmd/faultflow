import {
  getSystemPrefersDark,
  resolveTheme,
  setThemePreference,
  THEME_ATTRIBUTE,
  THEME_AUTO_DARK_DONE_SESSION_KEY,
  THEME_FLOWY_OPT_OUT_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

export const THEME_RIPPLE_DURATION_MS = 450;
export const THEME_RIPPLE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
export const FLOWY_THEME_CHANGE_EVENT = "faultflow:flowy-theme-change";
export const FLOWY_THEME_INTERACTION_EVENT = "faultflow:flowy-theme-interaction";
export const FLOWY_THEME_OPT_OUT_EVENT = "faultflow:flowy-theme-opt-out";
export const FLOWY_SUNGLASSES_SESSION_KEY = "faultflow_session_flowy_sunglasses_done";

export interface ThemeRipplePoint {
  x: number;
  y: number;
}

export interface ThemeRippleGeometry extends ThemeRipplePoint {
  radius: number;
}

export type ThemeChangeSource = "manual" | "flowy";

export interface FlowyThemeChange {
  theme: ResolvedTheme;
  source: ThemeChangeSource;
}

export type ThemeTransitionMode = "view-transition" | "fallback" | "instant";

interface ViewTransitionLike {
  finished?: Promise<unknown>;
}

type ViewTransitionDocument = {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

function finite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

export function getThemeRippleGeometry(
  point: ThemeRipplePoint,
  viewportWidth: number,
  viewportHeight: number,
): ThemeRippleGeometry {
  const width = Math.max(0, finite(viewportWidth, 0));
  const height = Math.max(0, finite(viewportHeight, 0));
  const x = Math.min(width, Math.max(0, finite(point.x, width / 2)));
  const y = Math.min(height, Math.max(0, finite(point.y, height / 2)));
  const radius = Math.max(
    Math.hypot(x, y),
    Math.hypot(width - x, y),
    Math.hypot(x, height - y),
    Math.hypot(width - x, height - y),
  );
  return { x, y, radius };
}

/** Finds the visible real header toggle; closed mobile menus fall back to the menu corner. */
export function getThemeRippleOrigin(): ThemeRipplePoint {
  if (typeof window === "undefined" || typeof document === "undefined") return { x: 24, y: 32 };
  const toggles = Array.from(document.querySelectorAll<HTMLElement>('[data-flowy-theme-toggle="true"]'));
  for (const toggle of toggles) {
    const rect = toggle.getBoundingClientRect();
    const style = window.getComputedStyle(toggle);
    if (style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0) {
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
  }
  const rtl = document.documentElement.dir === "rtl";
  return { x: rtl ? 24 : Math.max(24, window.innerWidth - 24), y: 32 };
}

export function isFlowyThemeOptedOut(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function subscribeToFlowyThemeOptOut(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_FLOWY_OPT_OUT_STORAGE_KEY) listener();
  };
  window.addEventListener(FLOWY_THEME_OPT_OUT_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(FLOWY_THEME_OPT_OUT_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getFlowyThemeOptOutServerSnapshot(): boolean {
  return false;
}

export function setFlowyThemeOptOut(optOut: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (optOut) window.localStorage.setItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY, "1");
    else window.localStorage.removeItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY);
  } catch {
    // Keep the preference usable for this mount when storage is blocked.
  }
  window.dispatchEvent(new Event(FLOWY_THEME_OPT_OUT_EVENT));
  if (optOut) signalFlowyThemeInteraction();
}

export function isFlowyAutoDarkDone(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(THEME_AUTO_DARK_DONE_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function markFlowyAutoDarkDone(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(THEME_AUTO_DARK_DONE_SESSION_KEY, "1");
  } catch {
    // The current component instance still owns its one-shot timer.
  }
}

export function signalFlowyThemeInteraction(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(FLOWY_THEME_INTERACTION_EVENT));
}

export function subscribeToFlowyThemeChanges(listener: (change: FlowyThemeChange) => void): () => void {
  const onThemeChange = (event: Event) => listener((event as CustomEvent<FlowyThemeChange>).detail);
  window.addEventListener(FLOWY_THEME_CHANGE_EVENT, onThemeChange);
  return () => window.removeEventListener(FLOWY_THEME_CHANGE_EVENT, onThemeChange);
}

function publishThemeChange(theme: ResolvedTheme, source: ThemeChangeSource): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<FlowyThemeChange>(FLOWY_THEME_CHANGE_EVENT, {
    detail: { theme, source },
  }));
}

function isReducedMotion(): boolean {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function rippleEdgeColor(theme: ResolvedTheme): string {
  return theme === "dark" ? "rgb(34 211 238 / 72%)" : "rgb(255 247 210 / 86%)";
}

function setRippleVariables(root: HTMLElement, geometry: ThemeRippleGeometry, theme: ResolvedTheme): void {
  root.style.setProperty("--theme-ripple-x", `${geometry.x}px`);
  root.style.setProperty("--theme-ripple-y", `${geometry.y}px`);
  root.style.setProperty("--theme-ripple-max", `${geometry.radius}px`);
  root.style.setProperty("--theme-ripple-edge-color", rippleEdgeColor(theme));
}

function clearRippleVariables(root: HTMLElement): void {
  root.style.removeProperty("--theme-ripple-x");
  root.style.removeProperty("--theme-ripple-y");
  root.style.removeProperty("--theme-ripple-max");
  root.style.removeProperty("--theme-ripple-edge-color");
}

function applyAndPublish(preference: ThemePreference, theme: ResolvedTheme, source: ThemeChangeSource): void {
  setThemePreference(preference);
  publishThemeChange(theme, source);
}

/** Apply the existing preference store through native View Transitions or a decorative CSS ripple. */
export function changeThemeWithRipple(
  preference: ThemePreference,
  source: ThemeChangeSource = "manual",
  origin?: ThemeRipplePoint,
): ThemeTransitionMode {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return "instant";
  }
  if (source === "manual") signalFlowyThemeInteraction();

  const root = document.documentElement;
  const current = root.getAttribute(THEME_ATTRIBUTE) === "dark" ? "dark" : "light";
  const next = resolveTheme(preference, getSystemPrefersDark());
  if (current === next || isReducedMotion()) {
    applyAndPublish(preference, next, source);
    return "instant";
  }

  const geometry = getThemeRippleGeometry(
    origin ?? getThemeRippleOrigin(),
    window.innerWidth,
    window.innerHeight,
  );
  const transitionDocument = document as unknown as ViewTransitionDocument;
  if (typeof transitionDocument.startViewTransition === "function") {
    setRippleVariables(root, geometry, next);
    let applied = false;
    const update = () => {
      if (applied) return;
      applied = true;
      applyAndPublish(preference, next, source);
    };
    try {
      const transition = transitionDocument.startViewTransition(update);
      const cleanupTimer = window.setTimeout(() => clearRippleVariables(root), THEME_RIPPLE_DURATION_MS);
      transition.finished?.then(
        () => {
          window.clearTimeout(cleanupTimer);
          clearRippleVariables(root);
        },
        () => {
          window.clearTimeout(cleanupTimer);
          clearRippleVariables(root);
        },
      );
      return "view-transition";
    } catch {
      clearRippleVariables(root);
      update();
      return "instant";
    }
  }

  const ripple = document.createElement("div");
  ripple.setAttribute("aria-hidden", "true");
  ripple.setAttribute("data-theme-ripple", next);
  ripple.style.pointerEvents = "none";
  ripple.style.setProperty("--theme-ripple-x", `${geometry.x}px`);
  ripple.style.setProperty("--theme-ripple-y", `${geometry.y}px`);
  ripple.style.setProperty("--theme-ripple-max", `${geometry.radius}px`);
  ripple.style.setProperty("--theme-ripple-old-color", current === "dark" ? "#0b1220" : "#ffffff");
  ripple.style.setProperty("--theme-ripple-edge-color", rippleEdgeColor(next));
  document.body.append(ripple);
  applyAndPublish(preference, next, source);
  window.setTimeout(() => ripple.remove(), THEME_RIPPLE_DURATION_MS);
  return "fallback";
}

/** Restore the current resolved theme when the auto-dark bootstrap temporarily starts in Light. */
export function restoreStoredThemeIfNeeded(preference: ThemePreference): void {
  if (typeof document === "undefined") return;
  const theme = resolveTheme(preference, getSystemPrefersDark());
  setThemePreference(preference);
  publishThemeChange(theme, "flowy");
}
