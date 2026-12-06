"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { FlowyCharacter } from "@/components/mascot/FlowyCharacter";
import { FlowyDrawer } from "@/components/mascot/FlowyDrawer";
import { useFlowy } from "@/components/mascot/FlowyProvider";
import { isEmergencyPath, type FlowyMessageKey } from "@/lib/mascot/flowy-state";
import { FLOWY_RESUME_EVENT, FLOWY_RESUME_STORAGE_KEY, readValidatedResumeProgress } from "@/lib/mascot/resume-tracker";

export const FLOWY_WELCOME_SESSION_KEY = "faultflow_flowy_welcomed";
export const FLOWY_WELCOME_DURATION_MS = 5500;
export const FLOWY_IDLE_DURATION_MS = 45_000;
export const FLOWY_SKIT_INTERVAL_MS = 22_000;
export const FLOWY_SKIT_VISIBLE_MS = 5600;
export const FLOWY_TRAVEL_DURATION_MS = 450;
export const FLOWY_POKE_WINDOW_MS = 2500;

const TRAVEL_VARIANTS = ["hop", "glide", "warp"] as const;
const SKITS = ["fridge", "wrench", "antenna"] as const;
type TravelVariant = (typeof TRAVEL_VARIANTS)[number];
type SkitKind = (typeof SKITS)[number];

const ENGLISH_COPY: Record<string, string> = {
  "flowy.intro": "Hi, I'm Flowy! A bit clumsy, sure—but tap me anytime you need a hand.",
  "flowy.dizzy": "Whoa, dizzy! Let's fix an appliance instead.",
  "flowy.offline": "No signal? No problem—I work offline!",
};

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

function SkitScene({ kind }: { kind: SkitKind }) {
  if (kind === "fridge") {
    return (
      <div className="flowy-skit-scene flowy-skit-fridge" data-skit="fridge" aria-hidden="true" style={{ pointerEvents: "none" }}>
        <FlowyCharacter className="flowy-skit-robot" mood="surprised" prop="wrench" size="sm" decorative />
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

  if (kind === "wrench") {
    return (
      <div className="flowy-skit-scene flowy-skit-wrench" data-skit="wrench" aria-hidden="true" style={{ pointerEvents: "none" }}>
        <FlowyCharacter className="flowy-skit-robot" mood="happy" prop="wrench" size="sm" decorative />
        <span className="flowy-skit-spark" aria-hidden="true">✦</span>
      </div>
    );
  }

  return (
    <div className="flowy-skit-scene flowy-skit-antenna" data-skit="antenna" aria-hidden="true" style={{ pointerEvents: "none" }}>
      <FlowyCharacter className="flowy-skit-robot" mood="happy" prop="none" size="sm" decorative />
      <span className="flowy-skit-spark" aria-hidden="true">✦</span>
      <span className="flowy-skit-ping" aria-hidden="true">ping!</span>
    </div>
  );
}

function getCopy(messageKey: FlowyMessageKey | null): string | null {
  if (!messageKey) return null;
  return ENGLISH_COPY[messageKey] ?? null;
}

export function FlowyStage() {
  const pathname = usePathname();
  const flowy = useFlowy();
  const { say, setMood, setOpen } = flowy;
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [welcomeVisible, setWelcomeVisible] = useState(false);
  const [sleepy, setSleepy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [resumeAvailable, setResumeAvailable] = useState(false);
  const [skit, setSkit] = useState<SkitKind | null>(null);
  const [travel, setTravel] = useState<TravelVariant | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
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
    && (pathname === "/" || pathname === "/tools");
  const offlineCompanion = offline && !flowy.safetyMode;
  const mood = offlineCompanion ? "flashlight" : sleepy ? "sleepy" : flowy.mood;
  const prop = offlineCompanion ? "flashlight" : sleepy ? "goggles" : flowy.prop;
  const speech = getCopy(flowy.messageKey);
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
    if (!canAnimate) return;
    let idleTimer: number | undefined;
    const resetIdleTimer = () => {
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      if (sleepyRef.current) {
        sleepyRef.current = false;
        setSleepy(false);
        setMood("surprised", 650);
      }
      idleTimer = window.setTimeout(() => {
        sleepyRef.current = true;
        setSleepy(true);
      }, FLOWY_IDLE_DURATION_MS);
    };
    const activityEvents: Array<keyof WindowEventMap> = ["pointermove", "touchstart", "keydown", "scroll"];
    resetIdleTimer();
    for (const eventName of activityEvents) window.addEventListener(eventName, resetIdleTimer, { passive: true });
    return () => {
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      for (const eventName of activityEvents) window.removeEventListener(eventName, resetIdleTimer);
    };
  }, [canAnimate, setMood]);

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
        const kind = SKITS[nextSkit % SKITS.length];
        nextSkit += 1;
        setSkit(kind);
        setMood(kind === "fridge" ? "surprised" : "happy", FLOWY_SKIT_VISIBLE_MS);
        hideTimer = window.setTimeout(() => setSkit(null), FLOWY_SKIT_VISIBLE_MS);
        schedule();
      }, FLOWY_SKIT_INTERVAL_MS);
    };
    schedule();
    return () => {
      if (showTimer !== undefined) window.clearTimeout(showTimer);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
    };
  }, [canSkit, setMood]);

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

  if (!flowy.isReady || isEmergency || flowy.isSnoozed) return null;

  return (
    <div
      ref={rootRef}
      className="flowy-stage fixed end-4 z-[60] flex flex-col items-end pointer-events-none"
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)", pointerEvents: "none" }}
      data-flowy-stage="true"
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
          {ENGLISH_COPY["flowy.offline"]}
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
          <p className="min-w-0 flex-1">{welcomeVisible ? speech ?? ENGLISH_COPY["flowy.intro"] : transientSpeech}</p>
          {welcomeVisible && (
            <button
              type="button"
              className="-me-1 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-canvas-muted"
              aria-label="Dismiss Flowy's welcome message"
              onClick={dismissWelcome}
              style={{ pointerEvents: "auto" }}
            >
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
      )}
      {sleepy && <span className="flowy-sleepy-zzz" aria-hidden="true">Zzz</span>}
      <button
        type="button"
        className="flowy-launcher group pointer-events-auto relative inline-flex h-14 w-14 items-center justify-center rounded-full border-2 border-slate-800 bg-white shadow-lg transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-500"
        aria-label="Flowy, appliance repair helper"
        aria-expanded={flowy.isOpen}
        aria-controls="flowy-helper-drawer"
        data-testid="flowy-launcher"
        onClick={handleLauncherClick}
        onPointerEnter={() => flowy.setMood("happy", 800)}
        style={{ pointerEvents: "auto" }}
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
