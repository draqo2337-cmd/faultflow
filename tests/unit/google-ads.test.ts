import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONSENT_POLICY_VERSION, CONSENT_STORAGE_KEY } from "@/lib/privacy/consent-storage";

const EVENT_NAMES = [
  "diagnostic_tree_completed",
  "quote_check_submitted",
  "error_code_viewed",
  "blink_counter_used",
  "emergency_guide_opened",
] as const;

async function loadGoogleAds(id: string | undefined) {
  vi.resetModules();
  if (id === undefined) vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_ID", "");
  else vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_ID", id);
  return import("@/lib/analytics/google-ads");
}

function saveConsent(personalization: "unset" | "granted" | "denied", ccpaOptOut = false) {
  if (personalization === "unset" && !ccpaOptOut) {
    window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({
    policyVersion: CONSENT_POLICY_VERSION,
    personalization,
    ccpaOptOut,
  }));
}

beforeEach(() => {
  window.history.replaceState({}, "", "/diagnose");
  window.localStorage.removeItem(CONSENT_STORAGE_KEY);
  delete window.gtag;
  delete window.dataLayer;
});

afterEach(() => {
  vi.unstubAllEnvs();
  delete window.gtag;
  delete window.dataLayer;
  window.history.replaceState({}, "", "/");
});

describe("Google Ads event safety", () => {
  it.each([undefined, "", "   "]) ("is a clean no-op when the Google Ads ID is %s", async (id) => {
    const analytics = await loadGoogleAds(id);
    saveConsent("granted");
    expect(analytics.getGoogleAdsId()).toBeNull();
    expect(analytics.getGoogleAdsScriptUrl()).toBeNull();
    expect(analytics.updateGoogleAdsConsent("granted", false)).toBe(false);
    expect(analytics.trackGoogleAdsEvent("diagnostic_tree_completed", "safe-test-key")).toBe(false);
    expect(window.gtag).toBeUndefined();
    expect(window.dataLayer).toBeUndefined();
  });

  it("builds a script URL and grants only ad storage for optional measurement", async () => {
    const analytics = await loadGoogleAds("AW-123456789");
    expect(analytics.getGoogleAdsScriptUrl()).toBe("https://www.googletagmanager.com/gtag/js?id=AW-123456789");
    expect(analytics.updateGoogleAdsConsent("unset", false)).toBe(true);
    expect(analytics.updateGoogleAdsConsent("granted", false)).toBe(true);
    const consentUpdates = window.dataLayer?.filter((entry) => Array.isArray(entry) && entry[0] === "consent") as unknown[][];
    expect(consentUpdates).toHaveLength(2);
    expect(consentUpdates[0]).toEqual(["consent", "update", {
      ad_storage: "denied",
      analytics_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    }]);
    expect(consentUpdates[1]).toEqual(["consent", "update", {
      ad_storage: "granted",
      analytics_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    }]);
  });

  it("keeps every Google consent category denied when the CCPA opt-out is active", async () => {
    const analytics = await loadGoogleAds("AW-123456789");
    expect(analytics.updateGoogleAdsConsent("granted", true)).toBe(true);
    const update = window.dataLayer?.find(
      (entry) => Array.isArray(entry) && entry[0] === "consent",
    ) as unknown[] | undefined;
    expect(update).toEqual(["consent", "update", {
      ad_storage: "denied",
      analytics_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    }]);
  });

  it("uses a fixed site-root location and disables automatic pageviews", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://faultflow.example");
    const analytics = await loadGoogleAds("AW-123456789");
    window.history.replaceState({}, "", "/error-codes/bosch/E18?search=washer");
    expect(analytics.updateGoogleAdsConsent("granted", false)).toBe(true);

    const configCall = window.dataLayer?.find(
      (entry) => Array.isArray(entry) && entry[0] === "config",
    ) as unknown[] | undefined;
    expect(configCall).toEqual(["config", "AW-123456789", {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: "https://faultflow.example/",
      page_path: "/",
      page_title: "FaultFlow",
      page_referrer: "",
    }]);
    expect(JSON.stringify(configCall)).not.toContain("/error-codes");
    expect(JSON.stringify(configCall)).not.toContain("search=washer");
  });

  it.each(["unset", "denied"] as const)("blocks conversions when consent is %s", async (state) => {
    const analytics = await loadGoogleAds("AW-123456789");
    saveConsent(state);
    expect(analytics.trackGoogleAdsEvent("diagnostic_tree_completed", `blocked-${state}`)).toBe(false);
    expect(window.dataLayer?.some((entry) => Array.isArray(entry) && entry[0] === "event")).not.toBe(true);
  });

  it("rejects event names outside the approved runtime allowlist", async () => {
    const analytics = await loadGoogleAds("AW-123456789");
    saveConsent("granted");
    expect(analytics.trackGoogleAdsEvent("unapproved_event" as never, "private-test-key")).toBe(false);
    expect(window.dataLayer).toBeUndefined();
  });

  it("deduplicates each approved event and sends no event parameters or sensitive dedupe values", async () => {
    const analytics = await loadGoogleAds("AW-123456789");
    saveConsent("granted");
    const sensitiveValues = [
      "model-XYZ-123",
      "E18",
      "search query: Bosch washer",
      "quote amount: 480.25",
      "owner@example.test",
      "gas-smell",
    ];

    for (const [index, name] of EVENT_NAMES.entries()) {
      expect(analytics.trackGoogleAdsEvent(name, sensitiveValues[index] ?? `private-${index}`)).toBe(true);
      expect(analytics.trackGoogleAdsEvent(name, sensitiveValues[index] ?? `private-${index}`)).toBe(false);
    }

    const eventCalls = window.dataLayer?.filter((entry) => Array.isArray(entry) && entry[0] === "event") as unknown[][];
    expect(eventCalls).toEqual(EVENT_NAMES.map((name) => ["event", name]));
    const serializedCalls = JSON.stringify(window.dataLayer);
    for (const sensitiveValue of sensitiveValues) expect(serializedCalls).not.toContain(sensitiveValue);
  });

  it("never emits a conversion event on /contact, including nested contact paths", async () => {
    const analytics = await loadGoogleAds("AW-123456789");
    saveConsent("granted");
    for (const path of ["/contact", "/contact/", "/contact/privacy-request"]) {
      window.history.replaceState({}, "", path);
      expect(analytics.trackGoogleAdsEvent("quote_check_submitted", `contact-${path}`)).toBe(false);
    }
    expect(window.dataLayer?.some((entry) => Array.isArray(entry) && entry[0] === "event")).not.toBe(true);
  });

  it("revocation makes subsequent conversions a no-op", async () => {
    const analytics = await loadGoogleAds("AW-123456789");
    saveConsent("granted");
    expect(analytics.trackGoogleAdsEvent("error_code_viewed", "before-revocation")).toBe(true);
    saveConsent("denied");
    expect(analytics.trackGoogleAdsEvent("error_code_viewed", "after-revocation")).toBe(false);
    const eventCalls = window.dataLayer?.filter((entry) => Array.isArray(entry) && entry[0] === "event") as unknown[][];
    expect(eventCalls).toEqual([["event", "error_code_viewed"]]);
  });
});
