"use client";

import { PrivacySettingsButton } from "@/components/layout/PrivacySettingsButton";
import { useI18n } from "@/lib/i18n/i18n-context";

const APPROVED_EVENT_NAMES = [
  "diagnostic_tree_completed",
  "quote_check_submitted",
  "error_code_viewed",
  "blink_counter_used",
  "emergency_guide_opened",
] as const;

export function PrivacyMeasurementDisclosure() {
  const { t } = useI18n();

  return (
    <section aria-labelledby="privacy-analytics">
      <h2 id="privacy-analytics" className="text-xl font-semibold text-ink">
        {t("privacy.policyAnalyticsTitle")}
      </h2>
      <p className="mt-2">{t("privacy.policyAnalyticsBody")}</p>
      <p className="mt-2">{t("privacy.policyEventNames")}</p>
      <ul className="mt-2 list-inside list-disc space-y-1">
        {APPROVED_EVENT_NAMES.map((eventName) => (
          <li key={eventName}>
            <code className="break-all rounded bg-canvas-muted px-1">{eventName}</code>
          </li>
        ))}
      </ul>
      <p className="mt-2">{t("privacy.policyWithdrawalBody")}</p>
      <div className="mt-3">
        <PrivacySettingsButton />
      </div>
    </section>
  );
}
