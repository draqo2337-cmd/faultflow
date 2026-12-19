"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { Flame, ShieldAlert, TriangleAlert, Waves, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EMERGENCY_SCENARIOS, getEmergencyContact, type EmergencyScenarioId } from "@/lib/emergency/scenarios";
import { MARKET_LABEL } from "@/lib/market/market";
import { useMarket } from "@/lib/market/market-context";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { MessageKey } from "@/lib/i18n/messages/en";
import { trackGoogleAdsEvent } from "@/lib/analytics/google-ads";

const SCENARIO_ICONS: Record<EmergencyScenarioId, LucideIcon> = {
  "water-leak": Waves,
  "smoke-fire": TriangleAlert,
  "gas-smell": Flame,
  "electrical-risk": Zap,
};

export function EmergencyMode() {
  const trackingKey = useId();
  const { market, marketReady } = useMarket();
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<EmergencyScenarioId | null>(null);
  const selected = EMERGENCY_SCENARIOS.find((scenario) => scenario.id === selectedId);
  const contact = selected ? getEmergencyContact(market, selected.id) : undefined;
  const emergencyText = (scenario: EmergencyScenarioId, part: string) => t(`emergency.${scenario}.${part}` as MessageKey);

  useEffect(() => {
    if (!selectedId || !selected || !contact || !marketReady) return;
    trackGoogleAdsEvent("emergency_guide_opened", `${trackingKey}:${selectedId}`);
  }, [contact, marketReady, selected, selectedId, trackingKey]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-pro-300 bg-pro-50 px-3 py-1.5 text-xs font-bold text-pro-900">
          <ShieldAlert aria-hidden="true" className="h-4 w-4" />{t("emergency.badge")}
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t("emergency.title")}</h1>
        <p className="mt-3 text-base leading-7 text-ink-soft">
          {t("emergency.intro")}
        </p>
      </header>

      <section aria-labelledby="emergency-scenarios-title" className="mt-7">
        <h2 id="emergency-scenarios-title" className="text-lg font-semibold text-ink">{t("emergency.question")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {EMERGENCY_SCENARIOS.map((scenario) => {
            const Icon = SCENARIO_ICONS[scenario.id];
            const isSelected = selectedId === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                aria-pressed={isSelected}
                aria-controls={selected && marketReady ? "emergency-checklist" : undefined}
                onClick={() => setSelectedId(scenario.id)}
                className={`flex min-h-[112px] items-center gap-4 rounded-xl border p-4 text-start transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pro-700 sm:p-5 ${isSelected ? "border-pro-700 bg-pro-100 text-pro-900" : "border-pro-300 bg-pro-50 text-pro-900 hover:border-pro-500 hover:bg-pro-100"}`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pro-100 text-pro-900">
                  <Icon aria-hidden="true" className="h-6 w-6" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold leading-5">{emergencyText(scenario.id, "title")}</span>
                  <span className="mt-1 block text-sm leading-5 opacity-85">{emergencyText(scenario.id, "summary")}</span>
                </span>
                <span className="sr-only">{isSelected ? t("common.selected") : t("common.showSafetySteps")}</span>
              </button>
            );
          })}
        </div>
      </section>

      {selected && contact && marketReady && (
        <section id="emergency-checklist" role="region" aria-labelledby="emergency-checklist-title" aria-live="polite" className="mt-6 rounded-2xl border-2 border-pro-500 bg-canvas p-5 shadow-sm sm:p-7">
          <div className="flex items-start gap-3">
            <TriangleAlert aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-pro-700" />
            <div>
              <h2 id="emergency-checklist-title" className="text-xl font-semibold text-ink">{emergencyText(selected.id, "title")}: {t("emergency.immediate")}</h2>
              <p className="mt-2 leading-6 text-ink-soft">{emergencyText(selected.id, "intro")}</p>
            </div>
          </div>
          <ol className="mt-5 space-y-3">
            {selected.steps.map((step, index) => (
              <li key={`${selected.id}-${index}`} className="flex items-start gap-3 rounded-lg border border-line bg-canvas-muted p-3.5 sm:p-4">
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pro-action text-sm font-bold text-white">{index + 1}</span>
                <span className="pt-1 leading-6 text-ink">{emergencyText(selected.id, `step${index + 1}`)}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-pro-300 bg-pro-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-pro-900">{contact.label} · {contact.number}</p>
              <p className="mt-1 text-sm leading-5 text-pro-900">{contact.detail} {t("emergency.market")}: {MARKET_LABEL[market]}.</p>
            </div>
            <a href={`tel:${contact.telephone}`} className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-md bg-pro-action px-4 font-semibold text-white hover:bg-pro-action-hover">
              {t("emergency.call")} {contact.number}
            </a>
          </div>
        </section>
      )}

      {selected && !marketReady && (
        <p role="status" className="mt-5 rounded-lg border border-line bg-canvas-muted p-4 text-sm leading-6 text-ink-soft">
          {t("emergency.contactWait")}
        </p>
      )}

      <section aria-labelledby="once-safe-title" className="mt-8 rounded-2xl border border-line bg-canvas-muted p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
        <div>
          <h2 id="once-safe-title" className="text-lg font-semibold text-ink">{t("emergency.onceSafe")}</h2>
          <p className="mt-1 text-sm leading-6 text-ink-soft">{t("emergency.onceSafeBody")}</p>
        </div>
        <Link href="/diagnose" className="mt-4 inline-flex min-h-[52px] shrink-0 items-center justify-center rounded-md bg-action px-5 font-semibold text-white hover:bg-action-hover sm:mt-0">
          {t("emergency.browseDiagnostics")}
        </Link>
      </section>

      <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-ink-soft">
        <ShieldAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-pro-700" />
        {t("emergency.danger")}
      </p>
    </div>
  );
}
