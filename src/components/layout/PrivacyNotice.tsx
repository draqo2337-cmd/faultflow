"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useConsent } from "@/lib/privacy/consent-context";
import { OPEN_PRIVACY_SETTINGS_EVENT } from "@/lib/privacy/privacy-events";

const STORAGE_KEY = "faultflow:privacy-notice-dismissed:v1";
const listeners = new Set<() => void>();

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function PrivacyNotice() {
  const dismissed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const { t } = useI18n();
  const { consent, setPersonalization, setCcpaOptOut } = useConsent();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [allowMeasurement, setAllowMeasurement] = useState(false);
  const [ccpaOptOut, setCcpaOptOutChoice] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dismissedForSession, setDismissedForSession] = useState(false);
  const isDismissed = dismissed || dismissedForSession;

  function dismissNotice() {
    setDismissedForSession(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // The notice can still be dismissed for the current tab when storage is unavailable.
    }
    for (const listener of listeners) listener();
  }

  const openSettings = useCallback(() => {
    setAllowMeasurement(consent.personalization === "granted" && !consent.ccpaOptOut);
    setCcpaOptOutChoice(consent.ccpaOptOut);
    setSaved(false);
    setSettingsOpen(true);
  }, [consent.ccpaOptOut, consent.personalization]);

  useEffect(() => {
    window.addEventListener(OPEN_PRIVACY_SETTINGS_EVENT, openSettings);
    return () => window.removeEventListener(OPEN_PRIVACY_SETTINGS_EVENT, openSettings);
  }, [openSettings]);

  if (isDismissed && !settingsOpen) return null;

  function acceptOptional() {
    setPersonalization(true);
    dismissNotice();
  }

  function rejectOptional() {
    setPersonalization(false);
    dismissNotice();
  }

  function saveChoices() {
    setPersonalization(allowMeasurement);
    setCcpaOptOut(ccpaOptOut);
    setSaved(true);
  }

  function closeSettings() {
    setSettingsOpen(false);
    if (!isDismissed) dismissNotice();
  }

  const preferenceText = consent.ccpaOptOut
    ? t("privacy.choiceDenied")
    : consent.personalization === "granted"
      ? t("privacy.choiceGranted")
      : consent.personalization === "denied"
        ? t("privacy.choiceDenied")
        : t("privacy.choiceUnset");

  return (
    <aside aria-label={t("privacy.noticeTitle")} className="border-b border-line bg-canvas-muted">
      <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-semibold text-ink">{settingsOpen ? t("privacy.settingsTitle") : t("privacy.noticeTitle")}</h2>
            {!settingsOpen && (
              <p className="mt-1 max-w-4xl text-sm leading-6 text-ink-soft">
                {t("privacy.noticeBody")} {" "}
                <Link href="/privacy-policy" className="font-semibold text-primary-700 underline underline-offset-2 hover:text-primary-800">
                  {t("footer.privacy")}
                </Link>
              </p>
            )}
            {settingsOpen && (
              <div className="mt-2 max-w-4xl space-y-3 text-sm leading-6 text-ink-soft">
                <p>{t("privacy.noticeBody")}</p>
                <p role="status" aria-live="polite">{preferenceText}</p>
                <label className="flex min-h-11 items-start gap-3 rounded-md py-2 text-ink">
                  <input
                    type="checkbox"
                    checked={allowMeasurement}
                    onChange={(event) => setAllowMeasurement(event.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-primary-700"
                  />
                  <span>{t("privacy.optionalMeasurement")}</span>
                </label>
                <label className="flex min-h-11 items-start gap-3 rounded-md py-2 text-ink">
                  <input
                    type="checkbox"
                    checked={ccpaOptOut}
                    onChange={(event) => setCcpaOptOutChoice(event.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-primary-700"
                  />
                  <span>{t("privacy.ccpaOptOut")}</span>
                </label>
                <Link href="/privacy-policy" className="inline-flex min-h-11 items-center font-semibold text-primary-700 underline underline-offset-2">
                  {t("footer.privacy")}
                </Link>
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {settingsOpen ? (
              <>
                <button type="button" onClick={saveChoices} className="inline-flex min-h-11 items-center justify-center rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700">
                  {t("privacy.save")}
                </button>
                <button type="button" onClick={closeSettings} className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-canvas px-4 text-sm font-medium text-ink hover:border-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700">
                  {t("privacy.close")}
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={acceptOptional} className="inline-flex min-h-11 items-center justify-center rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700">
                  {t("privacy.acceptOptional")}
                </button>
                <button type="button" onClick={rejectOptional} className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-canvas px-4 text-sm font-medium text-ink hover:border-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700">
                  {t("privacy.rejectOptional")}
                </button>
                <button type="button" onClick={openSettings} className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-canvas px-4 text-sm font-medium text-ink hover:border-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700">
                  {t("privacy.manage")}
                </button>
              </>
            )}
          </div>
        </div>
        {saved && <p className="sr-only" role="status">{t("privacy.saved")}</p>}
      </div>
    </aside>
  );
}
