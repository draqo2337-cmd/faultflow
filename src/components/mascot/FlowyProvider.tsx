"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  defaultPropForMood,
  FLOWY_SNOOZE_STORAGE_KEY,
  INITIAL_FLOWY_VISUAL_STATE,
  isEmergencyPath,
  type FlowyMessageKey,
  type FlowyMood,
  type FlowyProp,
  type FlowyVisualState,
  type QuoteVerdict,
} from "@/lib/mascot/flowy-state";

export const FLOWY_DARK_REVEAL_DURATION_MS = 750;
export const FLOWY_DARK_REVEAL_COOLDOWN_MS = 3000;

export interface FlowyContextValue extends FlowyVisualState {
  isSnoozed: boolean;
  isOpen: boolean;
  isReady: boolean;
  isEmergencyPage: boolean;
  isDarkModeRevealActive: boolean;
  setMood: (mood: FlowyMood, durationMs?: number) => void;
  say: (messageKey: FlowyMessageKey, durationMs?: number) => void;
  triggerCelebration: () => void;
  triggerSafetyMode: (active: boolean) => void;
  triggerQuoteReaction: (verdict: QuoteVerdict) => void;
  triggerDarkModeReveal: (onApplyDark: () => void) => void;
  cancelDarkModeReveal: () => void;
  toggleSnooze: () => void;
  setOpen: (open: boolean) => void;
}

interface SnoozeStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => boolean;
  set: (value: boolean) => void;
}

const FlowyContext = createContext<FlowyContextValue | null>(null);
const subscribeToHydration = () => () => undefined;
const getHydratedSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

function createSnoozeStore(): SnoozeStore {
  let memoryValue = false;
  const listeners = new Set<() => void>();

  const getSnapshot = () => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(FLOWY_SNOOZE_STORAGE_KEY) === "true";
    } catch {
      return memoryValue;
    }
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === FLOWY_SNOOZE_STORAGE_KEY || event.key === null) {
        memoryValue = event.key !== null && event.newValue === "true";
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const set = (value: boolean) => {
    memoryValue = value;
    try {
      if (value) window.localStorage.setItem(FLOWY_SNOOZE_STORAGE_KEY, "true");
      else window.localStorage.removeItem(FLOWY_SNOOZE_STORAGE_KEY);
    } catch {
      // Keep the in-memory preference usable if storage is blocked.
    }
    for (const listener of listeners) listener();
  };

  return { subscribe, getSnapshot, set };
}

export function FlowyProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [visual, setVisual] = useState<FlowyVisualState>(INITIAL_FLOWY_VISUAL_STATE);
  const [isOpen, setIsOpen] = useState(false);
  const [isDarkModeRevealActive, setDarkModeRevealActive] = useState(false);
  const [snoozeStore] = useState(createSnoozeStore);
  const isSnoozed = useSyncExternalStore(snoozeStore.subscribe, snoozeStore.getSnapshot, () => false);
  // Server and initial hydration share `false`; the client snapshot becomes true
  // only after hydration, without reading browser globals during server render.
  const isReady = useSyncExternalStore(
    subscribeToHydration,
    getHydratedSnapshot,
    getServerHydrationSnapshot,
  );
  const moodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const darkRevealTimer = useRef<number | null>(null);
  const lastDarkRevealAt = useRef<number | null>(null);

  const applyMood = useCallback((mood: FlowyMood, prop: FlowyProp, durationMs?: number) => {
    if (moodTimer.current) clearTimeout(moodTimer.current);
    setVisual((current) => ({ ...current, mood, prop }));

    if (typeof durationMs === "number" && Number.isFinite(durationMs) && durationMs > 0) {
      moodTimer.current = setTimeout(() => {
        setVisual((current) => ({
          ...current,
          mood: current.safetyMode ? "serious" : "idle",
          prop: current.safetyMode ? "goggles" : "none",
        }));
        moodTimer.current = null;
      }, durationMs);
    }
  }, []);

  const setMood = useCallback((mood: FlowyMood, durationMs?: number) => {
    const prop = mood === "serious" && visual.safetyMode ? "goggles" : defaultPropForMood(mood);
    applyMood(mood, prop, durationMs);
  }, [applyMood, visual.safetyMode]);

  const say = useCallback((messageKey: FlowyMessageKey, durationMs?: number) => {
    if (messageTimer.current) clearTimeout(messageTimer.current);
    setVisual((current) => ({ ...current, messageKey }));
    if (typeof durationMs === "number" && Number.isFinite(durationMs) && durationMs > 0) {
      messageTimer.current = setTimeout(() => {
        setVisual((current) => ({ ...current, messageKey: null }));
        messageTimer.current = null;
      }, durationMs);
    }
  }, []);

  const triggerCelebration = useCallback(() => {
    if (visual.safetyMode) return;
    applyMood("celebrate", "wrench", 1800);
    say("flowy.celebrationThanks", 1800);
  }, [applyMood, say, visual.safetyMode]);

  const triggerSafetyMode = useCallback((active: boolean) => {
    if (moodTimer.current) clearTimeout(moodTimer.current);
    moodTimer.current = null;
    setVisual((current) => ({
      ...current,
      safetyMode: active,
      mood: active ? "serious" : "idle",
      prop: active ? "goggles" : "none",
    }));
  }, []);

  const triggerQuoteReaction = useCallback((verdict: QuoteVerdict) => {
    if (visual.safetyMode) return;
    if (verdict === "red_flag") applyMood("detective", "magnifier", 2600);
    else if (verdict === "high") applyMood("serious", "none", 2200);
    else applyMood("happy", "none", 1800);
  }, [applyMood, visual.safetyMode]);

  const triggerDarkModeReveal = useCallback((onApplyDark: () => void) => {
    const reducedMotion = typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = Date.now();
    const coolingDown = lastDarkRevealAt.current !== null
      && now - lastDarkRevealAt.current < FLOWY_DARK_REVEAL_COOLDOWN_MS;
    if (typeof window === "undefined" || isSnoozed || reducedMotion || coolingDown) {
      onApplyDark();
      return;
    }

    lastDarkRevealAt.current = now;
    setDarkModeRevealActive(true);
    applyMood("flashlight", "flashlight", FLOWY_DARK_REVEAL_DURATION_MS);
    if (darkRevealTimer.current !== null) window.clearTimeout(darkRevealTimer.current);
    darkRevealTimer.current = window.setTimeout(() => {
      setDarkModeRevealActive(false);
      darkRevealTimer.current = null;
    }, FLOWY_DARK_REVEAL_DURATION_MS);
    onApplyDark();
  }, [applyMood, isSnoozed]);

  const cancelDarkModeReveal = useCallback(() => {
    if (darkRevealTimer.current === null) return;
    window.clearTimeout(darkRevealTimer.current);
    darkRevealTimer.current = null;
    setDarkModeRevealActive(false);
    if (moodTimer.current) clearTimeout(moodTimer.current);
    moodTimer.current = null;
    setVisual((current) => ({
      ...current,
      mood: current.safetyMode ? "serious" : "idle",
      prop: current.safetyMode ? "goggles" : "none",
    }));
  }, []);

  const toggleSnooze = useCallback(() => {
    const nextSnoozed = !isSnoozed;
    if (nextSnoozed) cancelDarkModeReveal();
    snoozeStore.set(nextSnoozed);
  }, [cancelDarkModeReveal, isSnoozed, snoozeStore]);

  useEffect(() => () => {
    if (moodTimer.current) clearTimeout(moodTimer.current);
    if (messageTimer.current) clearTimeout(messageTimer.current);
    if (darkRevealTimer.current !== null) window.clearTimeout(darkRevealTimer.current);
  }, []);

  const value = useMemo<FlowyContextValue>(() => ({
    ...visual,
    isSnoozed,
    isOpen,
    isReady,
    isDarkModeRevealActive,
    isEmergencyPage: isEmergencyPath(pathname),
    setMood,
    say,
    triggerCelebration,
    triggerSafetyMode,
    triggerQuoteReaction,
    triggerDarkModeReveal,
    cancelDarkModeReveal,
    toggleSnooze,
    setOpen: setIsOpen,
  }), [visual, isSnoozed, isOpen, isReady, isDarkModeRevealActive, pathname, setMood, say, triggerCelebration,
    triggerSafetyMode, triggerQuoteReaction, triggerDarkModeReveal, cancelDarkModeReveal, toggleSnooze]);

  return <FlowyContext.Provider value={value}>{children}</FlowyContext.Provider>;
}

export function useFlowyOptional(): FlowyContextValue | null {
  return useContext(FlowyContext);
}

export function useFlowy(): FlowyContextValue {
  const context = useFlowyOptional();
  if (!context) throw new Error("useFlowy must be used within a FlowyProvider");
  return context;
}
