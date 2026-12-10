"use client";

import { TranslatedText } from "@/lib/i18n/i18n-context";
import { OPEN_PRIVACY_SETTINGS_EVENT } from "@/lib/privacy/privacy-events";

export function PrivacySettingsButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_PRIVACY_SETTINGS_EVENT))}
      className="inline-flex min-h-[44px] items-center text-ink-soft hover:text-primary-700"
    >
      <TranslatedText id="footer.privacySettings" />
    </button>
  );
}
