"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getPublicEnv } from "@/lib/env";

/**
 * Consent-state provider ready for UK GDPR/PECR and US CCPA/CPRA.
 *
 * - `personalization` models the UK GDPR/PECR explicit opt-in for personalised
 *   advertising (`granted` required before any personalised ad loads).
 * - `ccpaOptOut` models the US CCPA/CPRA "Do Not Sell or Share" preference.
 * - Consent lives in localStorage only (no tracking, no third parties) and is
 *   read through `useSyncExternalStore`, so server render, hydration, and
 *   cross-tab `storage` events all stay consistent without setState-in-effect.
 * - The consent banner UI itself ships with the advertising architecture in
 *   Phase 6; this provider is the gate every ad/analytics loader must consult.
 */

export type ConsentStatus = "unset" | "granted" | "denied";

export interface ConsentState {
  /** UK GDPR / PECR opt-in for personalised advertising. */
  personalization: ConsentStatus;
  /** US CCPA/CPRA opt-out of sale/sharing of personal information. */
  ccpaOptOut: boolean;
  /** Policy version the user last acted on. Bump to force a re-prompt. */
  policyVersion: number;
}

export const CONSENT_POLICY_VERSION = 1;
const CONSENT_STORAGE_KEY = "faultflow:consent:v1";

const DEFAULT_CONSENT: ConsentState = {
  personalization: "unset",
  ccpaOptOut: false,
  policyVersion: CONSENT_POLICY_VERSION,
};

/* ── External store over localStorage ──────────────────────────────────── */

let snapshotCache: { raw: string | null; value: ConsentState } | null = null;
const listeners = new Set<() => void>();

function parseRaw(raw: string | null): ConsentState {
  if (!raw) return DEFAULT_CONSENT;
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    if (parsed.policyVersion !== CONSENT_POLICY_VERSION) return DEFAULT_CONSENT;
    return {
      personalization:
        parsed.personalization === "granted" || parsed.personalization === "denied"
          ? parsed.personalization
          : "unset",
      ccpaOptOut: parsed.ccpaOptOut === true,
      policyVersion: CONSENT_POLICY_VERSION,
    };
  } catch {
    return DEFAULT_CONSENT;
  }
}

/** Client snapshot with identity-stable caching (required by useSyncExternalStore). */
function getSnapshot(): ConsentState {
  const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
  if (!snapshotCache || snapshotCache.raw !== raw) {
    snapshotCache = { raw, value: parseRaw(raw) };
  }
  return snapshotCache.value;
}

/** Server snapshot: consent is unset until a client hydration confirms it. */
function getServerSnapshot(): ConsentState {
  return DEFAULT_CONSENT;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    // Fires for cross-tab changes; `key === null` covers clear()/.removeItem().
    if (event.key === CONSENT_STORAGE_KEY || event.key === null) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function writeConsent(update: (prev: ConsentState) => ConsentState): void {
  const next = update(getSnapshot());
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage may be unavailable (private mode); consent stays session-only.
  }
  const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
  snapshotCache = { raw, value: next };
  for (const listener of listeners) listener();
}

/* ── Context ───────────────────────────────────────────────────────────── */

interface ConsentContextValue {
  /** The current consent state (server render: the unset default). */
  consent: ConsentState;
  /** True once the client has hydrated (safe before rendering consent UI). */
  isLoaded: boolean;
  setPersonalization: (granted: boolean) => void;
  setCcpaOptOut: (optedOut: boolean) => void;
  resetConsent: () => void;
  /** Personalised ads require explicit opt-in AND no CCPA opt-out. */
  canLoadPersonalizedAds: boolean;
  /** Contextual (non-personalised) fallback once consent state is known. */
  canLoadNonPersonalizedAds: boolean;
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const consent = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // True on the client only — lets consumers avoid rendering consent UI during
  // the server/hydration pass where stored consent is not yet visible.
  const isLoaded = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const setPersonalization = useCallback((granted: boolean) => {
    writeConsent((prev) => ({
      ...prev,
      personalization: granted ? "granted" : "denied",
      policyVersion: CONSENT_POLICY_VERSION,
    }));
  }, []);

  const setCcpaOptOut = useCallback((optedOut: boolean) => {
    writeConsent((prev) => ({
      ...prev,
      ccpaOptOut: optedOut,
      policyVersion: CONSENT_POLICY_VERSION,
    }));
  }, []);

  const resetConsent = useCallback(() => {
    writeConsent((prev) => ({
      ...prev,
      personalization: "unset",
      ccpaOptOut: false,
      policyVersion: CONSENT_POLICY_VERSION,
    }));
  }, []);

  const value: ConsentContextValue = {
    consent,
    isLoaded,
    setPersonalization,
    setCcpaOptOut,
    resetConsent,
    canLoadPersonalizedAds:
      isLoaded && consent.personalization === "granted" && !consent.ccpaOptOut,
    canLoadNonPersonalizedAds: isLoaded,
  };

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function useConsent(): ConsentContextValue {
  const context = useContext(ConsentContext);
  if (!context) {
    throw new Error("useConsent() must be used inside <ConsentProvider>.");
  }
  return context;
}

/**
 * Pluggable privacy-friendly analytics loader.
 *
 * Loads NO script unless NEXT_PUBLIC_ANALYTICS_DOMAIN is configured. The
 * default endpoint is Plausible (cookieless, aggregate-only); swap the script
 * URL here for Umami/Cloudflare Web Analytics without touching consumers.
 * next.config.ts adds the matching CSP origins only when the domain is set.
 */
export function PrivacyAnalytics(): null {
  const domain = getPublicEnv().NEXT_PUBLIC_ANALYTICS_DOMAIN;

  useEffect(() => {
    if (!domain) return;
    if (document.querySelector("script[data-faultflow-analytics]")) return;
    const script = document.createElement("script");
    script.defer = true;
    script.setAttribute("data-faultflow-analytics", "true");
    script.setAttribute("data-domain", domain);
    script.src = "https://plausible.io/js/script.js";
    document.head.appendChild(script);
  }, [domain]);

  return null;
}
