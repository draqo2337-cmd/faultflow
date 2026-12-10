"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  CONSENT_POLICY_VERSION,
  CONSENT_STORAGE_KEY,
  DEFAULT_CONSENT,
  parseConsentState,
  type ConsentState,
} from "@/lib/privacy/consent-storage";

export { CONSENT_POLICY_VERSION, CONSENT_STORAGE_KEY } from "@/lib/privacy/consent-storage";
export type { ConsentState, ConsentStatus } from "@/lib/privacy/consent-storage";

/**
 * Consent-state provider ready for UK GDPR/PECR and US CCPA/CPRA.
 *
 * - `personalization` is the explicit opt-in for Google Ads measurement
 *   (`granted` is required before a tag or event runs).
 * - `ccpaOptOut` models the US CCPA/CPRA "Do Not Sell or Share" preference.
 * - Consent lives in localStorage only (no tracking, no third parties) and is
 *   read through `useSyncExternalStore`, so server render, hydration, and
 *   cross-tab `storage` events all stay consistent without setState-in-effect.
 * - The visible consent controls share this store; unset and denied both block
 *   optional measurement, and revocation is propagated to loaded tags.
 */

/* ── External store over localStorage ──────────────────────────────────── */

let snapshotCache: { raw: string | null; value: ConsentState } | null = null;
const listeners = new Set<() => void>();

/** Client snapshot with identity-stable caching (required by useSyncExternalStore). */
function getSnapshot(): ConsentState {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return snapshotCache?.value ?? DEFAULT_CONSENT;
  }
  if (!snapshotCache || snapshotCache.raw !== raw) {
    snapshotCache = { raw, value: parseConsentState(raw) };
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
  let raw: string | null = null;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    // Storage may be unavailable (private mode); consent stays session-only.
  }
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
