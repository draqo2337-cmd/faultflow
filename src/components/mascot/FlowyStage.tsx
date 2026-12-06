"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { FlowyCharacter } from "@/components/mascot/FlowyCharacter";
import { FlowyDrawer } from "@/components/mascot/FlowyDrawer";
import { useFlowy } from "@/components/mascot/FlowyProvider";
import { useI18n } from "@/lib/i18n/i18n-context";
import { isEmergencyPath } from "@/lib/mascot/flowy-state";
import { FLOWY_RESUME_EVENT, FLOWY_RESUME_STORAGE_KEY, readValidatedResumeProgress } from "@/lib/mascot/resume-tracker";
import { dispatchFlowyBehavior } from "@/lib/mascot/behavior-events";
import { nextFlowySkit, type FlowySkitKind } from "@/lib/mascot/behavior-machine";
import type { FlowyMessageKey } from "@/lib/mascot/flowy-state";

export const FLOWY_WELCOME_SESSION_KEY = "faultflow_flowy_welcomed";
export const FLOWY_WELCOME_DURATION_MS = 5500;
export const FLOWY_IDLE_DURATION_MS = 45_000;
export const FLOWY_SKIT_INTERVAL_MS = 22_000;
export const FLOWY_SKIT_VISIBLE_MS = 5600;
export const FLOWY_TRAVEL_DURATION_MS = 450;
export const FLOWY_POKE_WINDOW_MS = 2500;

const TRAVEL_VARIANTS = ["hop", "glide", "warp"] as const;
type TravelVariant = (typeof TRAVEL_VARIANTS)[number];
const SKIT_MESSAGES = {
  fridge: "flowy.fridge",
  spark: "flowy.spark",
  oil: "flowy.oil",
  music: "flowy.music",
  wrench: "flowy.juggle",
} as const satisfies Record<FlowySkitKind, FlowyMessageKey>;

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((listener: () => void) => {
    if (typeof window.matchMedia !== "function") return () => undefined;
    const media = window.matchMedia(query);
    media.addEventListener?.("change", listener);
    return () => media.removeEventListener?.("change", listener);
  }, [query]);
  const getSnapshot = useCallback(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia(query).matches;
  }, [query]);
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

function SkitScene({ kind }: { kind: FlowySkitKind }) {
  if (kind === "fridge") {
    return (
      <div className="flowy-skit-scene flowy-skit-fridge" data-skit="fridge" aria-hidden="true" style={{ pointerEvents: "none" }}>
        <FlowyCharacter className="flowy-skit-robot" mood="surprised" prop="ladder" size="sm" decorative />
        <svg className="flowy-skit-fridge-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 104 112" focusable="false">
          <rect x="30" y="8" width="58" height="89" rx="12" fill="#f8fafc" stroke="#0f172a" strokeWidth="4" />
          <path d="M31 46h56" stroke="#64748b" strokeWidth="3" />
          <path d="M76 25v13m0 18v13" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
          <circle cx="48" cy="28" r="5" fill="#22d3ee" stroke="#0f172a" strokeWidth="2" />
          <circle cx="65" cy="28" r="5" fill="#22d3ee" stroke="#0f172a" strokeWidth="2" />
          <ellipse cx="57" cy="37" rx="4" ry="5" fill="none" stroke="#0f172a" strokeWidth="2" />
          <path d="M20 101h48l-5 8H25Z" fill="#facc15" stroke="#854d0e" strokeWidth="3" strokeLinejoin="round" />
          <path d="m30 97 6-17h18l7 17M36 80v17m18-17v17" fill="none" stroke="#ca8a04" strokeWidth="4" strokeLinejoin="round" />
          <path d="m20 78 5-6m43 4 6 5" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (kind === "spark") {
    return (
      <div className="flowy-skit-scene flowy-skit-spark-chase" data-skit="spark" aria-hidden="true" style={{ pointerEvents: "none" }}>
        <FlowyCharacter className="flowy-skit-robot" mood="curious" prop="none" size="sm" decorative />
        <span className="flowy-skit-spark-bug" aria-hidden="true">✦</span>
      </div>
    );
  }

  const props = {
    oil: { mood: "happy", prop: "oil_mug" },
    music: { mood: "happy", prop: "musical_notes" },
    wrench: { mood: "happy", prop: "wrench" },
  } as const;
  return (
    <div className={`flowy-skit-scene flowy-skit-${kind}`} data-skit={kind} aria-hidden="true" style={{ pointerEvents: "none" }}>
      <FlowyCharacter className="flowy-skit-robot" mood={props[kind].mood} prop={props[kind].prop} size="sm" decorative />
      {kind === "oil" && <span className="flowy-skit-steam" aria-hidden="true">〰</span>}
      {kind === "music" && <span className="flowy-skit-spark" aria-hidden="true">♫</span>}
      {kind === "wrench" && <span className="flowy-skit-spark" aria-hidden="true">✦</span>}
    </div>
  );
}

export function FlowyStage() {
  const pathname = usePathname();
  const flowy = useFlowy();
  const { t } = useI18n();
  const { say, setMood, setOpen } = flowy;
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [welcomeVisible, setWelcomeVisible] = useState(false);
  const [sleepy, setSleepy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [resumeAvailable, setResumeAvailable] = useState(false);
  const [skit, setSkit] = useState<FlowySkitKind | null>(null);
  const [travel, setTravel] = useState<TravelVariant | null>(null);
  const [dockOffset, setDockOffset] = useState(0);
  const [dockObstructed, setDockObstructed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const dockOffsetRef = useRef(0);
  const restoreFocusAfterWake = useRef(false);
  const previousSnoozed = useRef<boolean | null>(null);
  const welcomeEvaluated = useRef(false);
  const lastPath = useRef<string | null>(null);
  const drawerPath = useRef<string | null>(null);
  const travelIndex = useRef(0);
  const taps = useRef<number[]>([]);
  const sleepyRef = useRef(false);

  const isEmergency = flowy.isEmergencyPage || isEmergencyPath(pathname);
  const canAnimate = flowy.isReady && !isEmergency && !flowy.isSnoozed;
  const canSkit = canAnimate
    && isDesktop
    && !prefersReducedMotion
    && !flowy.isOpen
    && !flowy.safetyMode
    && !sleepy
    && !["grumpy_angry", "poker_face", "blush_forgiven", "thinking", "sleepy"].includes(flowy.mood);
  const offlineCompanion = offline && !flowy.safetyMode;
  const mood = offlineCompanion ? "flashlight" : flowy.safetyMode ? flowy.mood : sleepy ? "sleepy" : flowy.mood;
  const prop = offlineCompanion ? "flashlight" : flowy.safetyMode ? flowy.prop : sleepy ? "goggles" : flowy.prop;
  const speech = flowy.messageKey ? t(flowy.messageKey) : null;
  const transientSpeech = flowy.messageKey === "flowy.intro" || flowy.isOpen ? null : speech;
  const showSpeech = !offlineCompanion && (welcomeVisible || transientSpeech);

  const dismissWelcome = useCallback(() => setWelcomeVisible(false), []);

  useEffect(() => {
    const updateConnection = () => setOffline(!navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  useEffect(() => {
    const updateResume = () => {
      setResumeAvailable(Boolean(readValidatedResumeProgress()));
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === FLOWY_RESUME_STORAGE_KEY || event.key === null) updateResume();
    };
    updateResume();
    window.addEventListener(FLOWY_RESUME_EVENT, updateResume);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(FLOWY_RESUME_EVENT, updateResume);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (!flowy.isReady || isEmergency || isDesktop) {
      const resetTimer = window.setTimeout(() => {
        dockOffsetRef.current = 0;
        setDockOffset(0);
        setDockObstructed(false);
      }, 0);
      return () => window.clearTimeout(resetTimer);
    }

    let scheduledCheck: number | undefined;
    const checkDock = () => {
      const root = rootRef.current;
      const button = root?.querySelector<HTMLElement>(
        '[data-testid="flowy-launcher"], [data-testid="flowy-wake-chip"]',
      );
      if (!button) return;

      const buttonRect = button.getBoundingClientRect();
      const width = buttonRect.right - buttonRect.left;
      const height = buttonRect.bottom - buttonRect.top;
      if (width <= 0 || height <= 0) return;

      const base = {
        left: buttonRect.left,
        right: buttonRect.right,
        top: buttonRect.top + dockOffsetRef.current,
        bottom: buttonRect.bottom + dockOffsetRef.current,
      };
      const blockers = Array.from(document.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [role="button"], footer, [role="dialog"], [data-cookie-banner], [data-testid*="cookie"], [data-testid*="privacy"], [role="region"][aria-label]',
      )).filter((element) => {
        if (root?.contains(element)) return false;
        const styles = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return styles.display !== "none" && styles.visibility !== "hidden"
          && rect.right > rect.left && rect.bottom > rect.top;
      }).map((element) => element.getBoundingClientRect());

      let raise = 0;
      let fits = true;
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const top = base.top - raise;
        const bottom = base.bottom - raise;
        const collisions = blockers.filter((rect) => (
          base.left < rect.right && base.right > rect.left && top < rect.bottom && bottom > rect.top
        ));
        if (collisions.length === 0) break;
        raise = Math.max(raise, ...collisions.map((rect) => bottom - rect.top + 8));
        if (base.top - raise < 8 || attempt === 11) {
          fits = false;
          break;
        }
      }

      const nextOffset = fits ? Math.max(0, Math.ceil(raise)) : 0;
      if (dockOffsetRef.current !== nextOffset) {
        dockOffsetRef.current = nextOffset;
        setDockOffset(nextOffset);
      }
      setDockObstructed((current) => current === !fits ? current : !fits);
    };
    const scheduleCheck = () => {
      if (scheduledCheck !== undefined) return;
      scheduledCheck = window.setTimeout(() => {
        scheduledCheck = undefined;
        checkDock();
      }, 0);
    };

    scheduleCheck();
    window.addEventListener("scroll", scheduleCheck, { passive: true });
    window.addEventListener("resize", scheduleCheck);
    const observer = new MutationObserver(scheduleCheck);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["dir", "class", "style", "hidden", "aria-hidden"],
    });
    return () => {
      if (scheduledCheck !== undefined) window.clearTimeout(scheduledCheck);
      window.removeEventListener("scroll", scheduleCheck);
      window.removeEventListener("resize", scheduleCheck);
      observer.disconnect();
    };
  }, [flowy.isReady, flowy.isSnoozed, isDesktop, isEmergency, pathname]);

  useEffect(() => {
    if (!canAnimate || flowy.isOpen || welcomeEvaluated.current) return;
    welcomeEvaluated.current = true;
    try {
      if (window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY) === "true") return;
      window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    } catch {
      // Continue for this mount; the ref still prevents repeat greetings on route changes.
    }
    const showTimer = window.setTimeout(() => {
      setWelcomeVisible(true);
      say("flowy.intro", FLOWY_WELCOME_DURATION_MS);
    }, 0);
    return () => window.clearTimeout(showTimer);
  }, [canAnimate, flowy.isOpen, say]);

  useEffect(() => {
    if (!welcomeVisible) return;
    const hideOnOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) dismissWelcome();
    };
    const hideOnScroll = () => dismissWelcome();
    const hideTimer = window.setTimeout(dismissWelcome, FLOWY_WELCOME_DURATION_MS);
    window.addEventListener("click", hideOnOutsideClick);
    window.addEventListener("scroll", hideOnScroll, true);
    return () => {
      window.clearTimeout(hideTimer);
      window.removeEventListener("click", hideOnOutsideClick);
      window.removeEventListener("scroll", hideOnScroll, true);
    };
  }, [dismissWelcome, welcomeVisible]);

  useEffect(() => {
    if (!canAnimate || flowy.safetyMode || prefersReducedMotion) {
      if (sleepyRef.current && (prefersReducedMotion || flowy.safetyMode)) {
        sleepyRef.current = false;
        setSleepy(false);
      }
      return;
    }
    let idleTimer: number | undefined;
    const resetIdleTimer = () => {
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      idleTimer = undefined;
      if (document.hidden) return;
      if (sleepyRef.current) {
        sleepyRef.current = false;
        setSleepy(false);
        setMood("surprised", 650);
        dispatchFlowyBehavior({ type: "wake" });
      }
      idleTimer = window.setTimeout(() => {
        sleepyRef.current = true;
        setSleepy(true);
        dispatchFlowyBehavior({ type: "nap" });
      }, FLOWY_IDLE_DURATION_MS);
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (idleTimer !== undefined) window.clearTimeout(idleTimer);
        idleTimer = undefined;
      } else if (!sleepyRef.current) {
        resetIdleTimer();
      }
    };
    const activityEvents: Array<keyof WindowEventMap> = ["pointermove", "touchstart", "keydown", "scroll"];
    resetIdleTimer();
    for (const eventName of activityEvents) window.addEventListener(eventName, resetIdleTimer, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      for (const eventName of activityEvents) window.removeEventListener(eventName, resetIdleTimer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [canAnimate, flowy.safetyMode, prefersReducedMotion, setMood]);

  useEffect(() => {
    if (!canSkit) {
      const resetTimer = window.setTimeout(() => setSkit(null), 0);
      return () => window.clearTimeout(resetTimer);
    }
    let showTimer: number | undefined;
    let hideTimer: number | undefined;
    let nextSkit = 0;
    const schedule = () => {
      showTimer = window.setTimeout(() => {
        const kind = nextFlowySkit(nextSkit);
        nextSkit += 1;
        setSkit(kind);
        dispatchFlowyBehavior({ type: "skit-start", skit: kind });
        setMood(kind === "fridge" ? "surprised" : "happy", FLOWY_SKIT_VISIBLE_MS);
        say(SKIT_MESSAGES[kind], FLOWY_SKIT_VISIBLE_MS);
        hideTimer = window.setTimeout(() => {
          setSkit(null);
          dispatchFlowyBehavior({ type: "skit-end" });
        }, FLOWY_SKIT_VISIBLE_MS);
        schedule();
      }, FLOWY_SKIT_INTERVAL_MS);
    };
    schedule();
    return () => {
      if (showTimer !== undefined) window.clearTimeout(showTimer);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
      dispatchFlowyBehavior({ type: "skit-end" });
    };
  }, [canSkit, say, setMood]);

  useEffect(() => {
    if (!pathname) return;
    const previousPath = lastPath.current;
    lastPath.current = pathname;
    if (!previousPath || previousPath === pathname || isEmergencyPath(pathname) || prefersReducedMotion) return;

    const variant = TRAVEL_VARIANTS[travelIndex.current % TRAVEL_VARIANTS.length];
    travelIndex.current += 1;
    setMood("happy", FLOWY_TRAVEL_DURATION_MS);
    const startTimer = window.setTimeout(() => setTravel(variant), 0);
    const endTimer = window.setTimeout(() => setTravel(null), FLOWY_TRAVEL_DURATION_MS);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(endTimer);
    };
  }, [pathname, prefersReducedMotion, setMood]);

  useEffect(() => {
    if (!pathname) return;
    const previousPath = drawerPath.current;
    drawerPath.current = pathname;
    if (previousPath && previousPath !== pathname) setOpen(false);
  }, [pathname, setOpen]);

  const handleTap = () => {
    if (["grumpy_angry", "poker_face", "blush_forgiven", "thinking", "sleepy"].includes(flowy.mood)) return;
    const now = Date.now();
    taps.current = taps.current.filter((timestamp) => now - timestamp <= FLOWY_POKE_WINDOW_MS);
    taps.current.push(now);
    if (taps.current.length >= 5) {
      taps.current = [];
      setMood("dizzy", 2400);
      say("flowy.dizzy", 2400);
      return;
    }
    setMood("happy", 800);
  };

  const handleLauncherClick = () => {
    handleTap();
    dismissWelcome();
    flowy.setOpen(!flowy.isOpen);
  };

  useEffect(() => {
    if (!flowy.isReady) return;
    if (previousSnoozed.current === null) {
      previousSnoozed.current = flowy.isSnoozed;
      return;
    }
    if (previousSnoozed.current === flowy.isSnoozed) return;
    previousSnoozed.current = flowy.isSnoozed;
    if (flowy.isSnoozed) {
      document.querySelector<HTMLButtonElement>('[data-testid="flowy-wake-chip"]')?.focus();
      return;
    }
    if (!restoreFocusAfterWake.current) return;
    restoreFocusAfterWake.current = false;
    launcherRef.current?.focus();
  }, [flowy.isReady, flowy.isSnoozed]);

  if (!flowy.isReady || isEmergency) return null;

  if (flowy.isSnoozed) {
    return (
      <div
        ref={rootRef}
        className="flowy-stage fixed end-4 z-[60] flex flex-col items-end pointer-events-none"
        style={{ bottom: `calc(env(safe-area-inset-bottom, 0px) + 1rem + ${dockOffset}px)`, pointerEvents: "none" }}
        data-flowy-stage="true"
        data-flowy-behavior="exploring"
        data-flowy-thinking-bulb="false"
        data-flowy-snoozed="true"
        data-flowy-dock-hidden={dockObstructed ? "true" : undefined}
      >
        <button
          type="button"
          className="flowy-wake-chip pointer-events-auto inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-slate-800 bg-white shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-500"
          aria-label={t("flowy.wake")}
          title={t("flowy.wake")}
          aria-expanded="false"
          data-testid="flowy-wake-chip"
          aria-hidden={dockObstructed || undefined}
          tabIndex={dockObstructed ? -1 : 0}
          onClick={() => {
            restoreFocusAfterWake.current = true;
            flowy.toggleSnooze();
          }}
          style={{ pointerEvents: "auto", ...(dockObstructed ? { visibility: "hidden" } : {}) }}
        >
          <FlowyCharacter mood="idle" prop="none" size="sm" decorative className="flowy-wake-character h-10 w-10" />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className="flowy-stage fixed end-4 z-[60] flex flex-col items-end pointer-events-none"
      style={{ bottom: `calc(env(safe-area-inset-bottom, 0px) + 1rem + ${dockOffset}px)`, pointerEvents: "none" }}
      data-flowy-stage="true"
      data-flowy-behavior="exploring"
      data-flowy-thinking-bulb="false"
      data-flowy-dock-hidden={dockObstructed ? "true" : undefined}
      data-travel={travel ?? undefined}
      data-sleepy={sleepy ? "true" : "false"}
    >
      <FlowyDrawer />
      {skit && canSkit && <SkitScene kind={skit} />}
      {offlineCompanion && (
        <div
          className="flowy-offline-badge mb-2 max-w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2 text-start text-sm font-medium text-amber-950 shadow-lg"
          style={{ pointerEvents: "none" }}
          role="status"
          aria-live="polite"
          data-testid="flowy-offline-badge"
        >
          {t("flowy.offline")}
        </div>
      )}
      {showSpeech && (
        <div
          className="flowy-welcome mb-2 flex max-w-[min(18rem,calc(100vw-2rem))] items-start gap-2 rounded-2xl border border-line bg-canvas p-3 text-start text-sm text-ink shadow-lg"
          style={{ pointerEvents: "none" }}
          role="status"
          aria-live="polite"
          data-testid={welcomeVisible ? "flowy-welcome" : "flowy-speech"}
        >
          <p className="min-w-0 flex-1">{welcomeVisible ? speech ?? t("flowy.intro") : transientSpeech}</p>
          {welcomeVisible && (
            <button
              type="button"
              className="-me-1 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-canvas-muted"
              aria-label={t("flowy.dismissWelcome")}
              onClick={dismissWelcome}
              style={{ pointerEvents: "auto" }}
            >
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
      )}
      <button
        type="button"
        className="flowy-apology mb-2 min-h-11 max-w-[min(18rem,calc(100vw-2rem))] items-center rounded-full border border-rose-300 bg-rose-50 px-4 text-sm font-semibold text-rose-900 shadow-md"
        data-testid="flowy-apologize"
        onClick={() => dispatchFlowyBehavior({ type: "apologize" })}
        style={{ pointerEvents: "auto" }}
      >
        {t("flowy.apologize")}
      </button>
      {sleepy && <span className="flowy-sleepy-zzz" aria-hidden="true">Zzz</span>}
      <button
        ref={launcherRef}
        type="button"
        className="flowy-launcher group pointer-events-auto relative inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-slate-800 bg-white shadow-lg transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-500 sm:h-14 sm:w-14"
        aria-label={t("flowy.launcherLabel")}
        aria-expanded={flowy.isOpen}
        aria-controls="flowy-helper-drawer"
        data-testid="flowy-launcher"
        aria-hidden={dockObstructed || undefined}
        tabIndex={dockObstructed ? -1 : 0}
        onClick={handleLauncherClick}
        onPointerEnter={() => flowy.setMood("happy", 800)}
        style={{ pointerEvents: "auto", ...(dockObstructed ? { visibility: "hidden" } : {}) }}
      >
        <FlowyCharacter mood={mood} prop={prop} size="sm" decorative className="flowy-launcher-character" />
        {resumeAvailable && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -end-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-cyan-500"
            data-testid="flowy-resume-indicator"
          />
        )}
      </button>
    </div>
  );
}
