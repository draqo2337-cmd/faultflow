import { getPublicEnv } from "@/lib/env";
import { hasExplicitAdvertisingConsent } from "@/lib/privacy/consent-storage";

export const GOOGLE_ADS_EVENT_NAMES = [
  "diagnostic_tree_completed",
  "quote_check_submitted",
  "error_code_viewed",
  "blink_counter_used",
  "emergency_guide_opened",
] as const;

export type GoogleAdsEventName = (typeof GOOGLE_ADS_EVENT_NAMES)[number];

type Gtag = (command: string, ...args: unknown[]) => void;
type GoogleConsentStatus = "unset" | "granted" | "denied";

const emittedEvents = new Set<string>();
let configuredId: string | null = null;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

export function getGoogleAdsId(): string | null {
  const id = getPublicEnv().NEXT_PUBLIC_GOOGLE_ADS_ID?.trim();
  return id ? id : null;
}

export function getGoogleAdsScriptUrl(): string | null {
  const id = getGoogleAdsId();
  return id ? `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}` : null;
}

function ensureGtag(): Gtag | null {
  if (typeof window === "undefined" || !getGoogleAdsId()) return null;
  window.dataLayer ??= [];
  window.gtag ??= (...args: unknown[]) => {
    window.dataLayer?.push(args);
  };
  return window.gtag;
}

function deniedConsent(status: GoogleConsentStatus, ccpaOptOut: boolean) {
  return status !== "granted" || ccpaOptOut;
}

export function updateGoogleAdsConsent(status: GoogleConsentStatus, ccpaOptOut: boolean): boolean {
  const id = getGoogleAdsId();
  const gtag = ensureGtag();
  if (!id || !gtag) return false;

  const adStorage = deniedConsent(status, ccpaOptOut) ? "denied" : "granted";
  gtag("consent", "update", {
    ad_storage: adStorage,
    analytics_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  if (adStorage === "granted") configureGoogleAds();
  return true;
}

export function configureGoogleAds(): boolean {
  const id = getGoogleAdsId();
  const gtag = ensureGtag();
  if (!id || !gtag) return false;
  if (configuredId === id) return true;

  const siteOrigin = new URL("/", getPublicEnv().NEXT_PUBLIC_SITE_URL).origin;
  gtag("config", id, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: `${siteOrigin}/`,
    page_path: "/",
    page_title: "FaultFlow",
    page_referrer: "",
  });
  configuredId = id;
  return true;
}

function isContactRoute(): boolean {
  if (typeof window === "undefined") return true;
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  return path === "/contact" || path.startsWith("/contact/");
}

/**
 * Send only an approved event name. The dedupe key stays in memory and is never
 * added to the Google payload; callers must use a per-action, non-user token.
 */
export function trackGoogleAdsEvent(name: GoogleAdsEventName, dedupeKey: string): boolean {
  if (!(GOOGLE_ADS_EVENT_NAMES as readonly string[]).includes(name)) return false;
  const id = getGoogleAdsId();
  if (!id || !dedupeKey || !hasExplicitAdvertisingConsent() || isContactRoute()) return false;
  const eventKey = `${name}:${dedupeKey}`;
  if (emittedEvents.has(eventKey)) return false;

  const gtag = ensureGtag();
  if (!gtag) return false;
  configureGoogleAds();
  emittedEvents.add(eventKey);
  gtag("event", name);
  return true;
}
