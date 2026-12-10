export const CONSENT_POLICY_VERSION = 1;
export const CONSENT_STORAGE_KEY = "faultflow:consent:v1";

export type ConsentStatus = "unset" | "granted" | "denied";

export interface ConsentState {
  personalization: ConsentStatus;
  ccpaOptOut: boolean;
  policyVersion: number;
}

export const DEFAULT_CONSENT: ConsentState = {
  personalization: "unset",
  ccpaOptOut: false,
  policyVersion: CONSENT_POLICY_VERSION,
};

export function parseConsentState(raw: string | null): ConsentState {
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

export function hasExplicitAdvertisingConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const consent = parseConsentState(window.localStorage.getItem(CONSENT_STORAGE_KEY));
    return consent.personalization === "granted" && !consent.ccpaOptOut;
  } catch {
    return false;
  }
}
