"use client";

import Link from "next/link";
import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { Activity, ExternalLink, Info, RotateCcw } from "lucide-react";
import { CameraBlinkScanner } from "@/components/tools/CameraBlinkScanner";
import {
  blinkCodeApplianceOptions,
  blinkCodeBrandOptions,
  blinkCodeEntries,
  findBlinkCode,
  type BlinkCodeBrand,
} from "@/data/blink-codes";
import type { CatalogAppliance, ErrorSeverity } from "@/types/catalog";
import { useI18n } from "@/lib/i18n/i18n-context";
import { trackGoogleAdsEvent } from "@/lib/analytics/google-ads";
import {
  BLINK_PAUSE_THRESHOLD_MS,
  createBlinkSession,
  finishBlinkCycle,
  recordBlink,
} from "@/lib/tools/blink-counter";

const SEVERITY_STYLES: Record<ErrorSeverity, { label: string; className: string }> = {
  diy: { label: "Routine check", className: "border-diy-300 bg-diy-50 text-diy-900" },
  caution: { label: "Use caution", className: "border-safety-300 bg-safety-50 text-safety-900" },
  pro_only: { label: "Service recommended", className: "border-pro-300 bg-pro-50 text-pro-900" },
};

function blinkWord(count: number): string {
  return count === 1 ? "blink" : "blinks";
}

export function BlinkCounter() {
  const { locale, t } = useI18n();
  const trackingKey = useId();
  const [brand, setBrand] = useState<BlinkCodeBrand>("whirlpool");
  const [appliance, setAppliance] = useState<CatalogAppliance>("washing-machine");
  const [indicator, setIndicator] = useState("");
  const [session, setSession] = useState(createBlinkSession);
  const [mode, setMode] = useState<"manual" | "camera">("manual");

  useEffect(() => {
    if (session.count === 0) return;
    const timer = window.setTimeout(
      () => setSession((current) => finishBlinkCycle(current)),
      BLINK_PAUSE_THRESHOLD_MS + 1,
    );
    return () => window.clearTimeout(timer);
  }, [session.count, session.lastTapAt]);

  const indicatorOptions = Array.from(new Set(
    blinkCodeEntries
      .filter((entry) => entry.brand === brand && entry.appliance === appliance)
      .map((entry) => entry.indicator),
  ));
  const match = session.completedCount === null || !indicator
    ? undefined
    : findBlinkCode(brand, appliance, session.completedCount, indicator);
  const brandLabel = blinkCodeBrandOptions.find((option) => option.slug === brand)?.label ?? brand;
  const applianceLabel = blinkCodeApplianceOptions.find((item) => item.slug === appliance)?.label ?? appliance;

  function resetCounter() {
    setSession(createBlinkSession());
  }

  function handleBrandChange(value: string) {
    setBrand(value as BlinkCodeBrand);
    setIndicator("");
    resetCounter();
  }

  function handleApplianceChange(value: string) {
    setAppliance(value as CatalogAppliance);
    setIndicator("");
    resetCounter();
  }

  function handleModeKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    let nextMode: "manual" | "camera" | undefined;
    if (event.key === "ArrowRight" || event.key === "End") nextMode = "camera";
    if (event.key === "ArrowLeft" || event.key === "Home") nextMode = "manual";
    if (!nextMode) return;
    event.preventDefault();
    setMode(nextMode);
    document.getElementById(nextMode === "manual" ? "blink-manual-tab" : "camera-blink-tab")?.focus();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-start">
      <section aria-labelledby="blink-settings-title" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
        <h2 id="blink-settings-title" className="text-lg font-semibold text-ink">{t("tools.appliance")}</h2>
        <div className="mt-4 space-y-4">
          <label htmlFor="blink-brand" className="block text-sm font-medium text-ink">
            {t("tools.brand")}
            <select
              id="blink-brand"
              value={brand}
              onChange={(event) => handleBrandChange(event.target.value)}
              className="mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink"
            >
              {blinkCodeBrandOptions.map((option) => (
                <option key={option.slug} value={option.slug}>{option.label}</option>
              ))}
            </select>
          </label>
          <label htmlFor="blink-appliance" className="block text-sm font-medium text-ink">
            {t("tools.applianceType")}
            <select
              id="blink-appliance"
              value={appliance}
              onChange={(event) => handleApplianceChange(event.target.value)}
              className="mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink"
            >
              {blinkCodeApplianceOptions.map((option) => (
                <option key={option.slug} value={option.slug}>{option.label}</option>
              ))}
            </select>
          </label>
          {indicatorOptions.length > 0 && (
            <div>
              <label htmlFor="blink-indicator" className="block text-sm font-medium text-ink">
                {t("tools.indicatorLabel")}
              </label>
              <select
                id="blink-indicator"
                value={indicator}
                aria-describedby="blink-indicator-help"
                onChange={(event) => {
                  setIndicator(event.target.value);
                  resetCounter();
                }}
                className="mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink"
              >
                <option value="">{t("tools.selectIndicator")}</option>
                {indicatorOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                <option value="__different__">{t("tools.differentIndicator")}</option>
              </select>
              <p id="blink-indicator-help" className="mt-1 text-xs leading-5 text-ink-soft">
                Some models assign different faults to different LEDs even when the blink count is the same. If your manual names another indicator, do not use a count-only result.
              </p>
            </div>
          )}
        </div>
        <p className="mt-5 flex items-start gap-2 rounded-lg border border-safety-300 bg-safety-50 p-3 text-sm leading-6 text-ink-soft">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-safety-700" />
          Blink meanings can vary by model and control panel. Treat any result as a starting point and confirm it in the exact model manual before acting.
        </p>
      </section>

      <div className="min-w-0">
        <div role="tablist" aria-label={t("tools.detectionMethod")} className="mb-3 grid grid-cols-2 gap-2 rounded-xl border border-line bg-canvas p-2">
          <button
            id="blink-manual-tab"
            type="button"
            role="tab"
            aria-selected={mode === "manual"}
            aria-controls="blink-manual-panel"
            tabIndex={mode === "manual" ? 0 : -1}
            onKeyDown={handleModeKeyDown}
            onClick={() => setMode("manual")}
            className={`min-h-[48px] rounded-lg px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${mode === "manual" ? "bg-action text-white" : "text-ink hover:bg-canvas-muted"}`}
          >
            {t("tools.manualMode")}
          </button>
          <button
            id="camera-blink-tab"
            type="button"
            role="tab"
            aria-selected={mode === "camera"}
            aria-controls="camera-blink-panel"
            tabIndex={mode === "camera" ? 0 : -1}
            onKeyDown={handleModeKeyDown}
            onClick={() => setMode("camera")}
            className={`min-h-[48px] rounded-lg px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${mode === "camera" ? "bg-action text-white" : "text-ink hover:bg-canvas-muted"}`}
          >
            {t("tools.cameraMode")}
          </button>
        </div>
        <section id="blink-manual-panel" role="tabpanel" aria-labelledby="blink-manual-tab" tabIndex={0} hidden={mode !== "manual"} className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary-700">
          <Activity aria-hidden="true" className="h-4 w-4" />
          {t("tools.manualCounter")}
        </div>
        <h2 id="blink-counter-title" className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          {t("tools.tapEveryBlink")}
        </h2>
        <p id="blink-counter-help" className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">
          {t("tools.counterHelp")}
        </p>

        <div className="mt-6 rounded-xl border border-line bg-canvas-muted p-4 sm:p-6">
          <div className="flex min-h-16 items-center justify-center gap-3" aria-hidden="true">
            {session.count > 0 ? (
              <>
                <span className="relative flex h-4 w-4">
                  <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-500 opacity-60" />
                  <span className="relative inline-flex h-4 w-4 rounded-full bg-primary-600" />
                </span>
                <span className="text-sm font-medium text-primary-700">{t("tools.listening")}</span>
              </>
            ) : (
              <span className="text-sm text-ink-soft">{t("tools.ready")}</span>
            )}
          </div>
          <p className="text-center font-mono text-5xl font-semibold tabular-nums text-ink" aria-label={`${session.count} blinks counted`}>
            {session.count}
          </p>
          <p className="mt-1 text-center text-sm text-ink-soft" aria-hidden="true">
            {blinkWord(session.count)} counted
          </p>
          <button
            type="button"
            onClick={() => {
              trackGoogleAdsEvent("blink_counter_used", trackingKey);
              setSession((current) => recordBlink(current, Date.now()));
            }}
            aria-describedby="blink-counter-help"
            className="mt-5 inline-flex min-h-[72px] w-full items-center justify-center rounded-xl bg-action px-5 text-lg font-semibold text-white shadow-sm transition-colors hover:bg-action-hover active:scale-[0.99] focus-visible:outline-offset-4"
          >
            {t("tools.tapEveryBlink")}
          </button>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p role="status" aria-live="polite" className="min-h-6 text-sm text-ink-soft">
              {session.count > 0
                ? `${session.count} ${blinkWord(session.count)} counted. Waiting for a pause to finish this cycle.`
                : session.completedCount !== null
                  ? `Cycle complete: ${session.completedCount} ${blinkWord(session.completedCount)}.`
                  : "No blinks counted yet."}
            </p>
            <button
              type="button"
              onClick={resetCounter}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line bg-canvas px-3 text-sm font-medium text-ink hover:border-primary-500 hover:bg-primary-50"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              {t("tools.resetCounter")}
            </button>
          </div>
        </div>

        {session.completedCount !== null && (
          <div className="mt-5" aria-live="polite">
            {match ? (
              <article className="rounded-xl border border-line bg-canvas p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink-soft">{brandLabel} · {applianceLabel}</p>
                    <h3 className="mt-1 text-xl font-semibold text-ink">
                      {session.completedCount} {blinkWord(session.completedCount)} — {match.code}
                    </h3>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${SEVERITY_STYLES[match.severity].className}`}>
                    {match.severity === "diy" ? t("tools.routineCheck") : match.severity === "caution" ? t("tools.useCaution") : t("tools.serviceRecommended")}
                  </span>
                </div>
                <p className="mt-3 leading-7 text-ink-soft">{match.meaning}</p>
                <p className="mt-3 rounded-lg bg-canvas-muted p-3 text-sm leading-6 text-ink-soft">
                  <strong className="text-ink">{t("tools.modelScope")}:</strong> {match.modelScopeNote}
                </p>
                {locale !== "en" && <p className="mt-3 text-xs leading-5 text-ink-soft">{t("technical.sourceLanguageNote")}</p>}
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  <Link href={match.faultflowHref} className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-primary-700 hover:underline">
                    {t("tools.openGuide")}
                    <ExternalLink aria-hidden="true" className="h-4 w-4" />
                  </Link>
                  <a href={match.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-ink-soft hover:text-primary-700 hover:underline">
                    {match.source.publisher} source
                    <ExternalLink aria-hidden="true" className="h-4 w-4" />
                  </a>
                </div>
              </article>
            ) : (
              <div className="rounded-xl border border-line bg-canvas p-5">
                <h3 className="font-semibold text-ink">{t("tools.noCodeMatch")}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-soft">
                  {indicatorOptions.length > 0 && !indicator
                    ? "Select the indicator label from your exact model manual before interpreting this count."
                    : `The static guide does not contain a verified mapping for ${session.completedCount} ${blinkWord(session.completedCount)} on this ${applianceLabel.toLowerCase()}${indicatorOptions.length > 0 ? ` using ${indicator === "__different__" ? "an unlisted indicator" : indicator}` : ""}. The pattern may depend on the exact model; check its manual rather than assuming a code.`}
                </p>
                <Link
                  href={`/error-codes?brand=${encodeURIComponent(brand)}&appliance=${encodeURIComponent(appliance)}`}
                  className="mt-3 inline-flex min-h-[44px] items-center font-semibold text-primary-700 hover:underline"
                >
                  {t("tools.browseCatalog")}
                </Link>
              </div>
            )}
          </div>
        )}
      </section>
        <div id="camera-blink-panel" role="tabpanel" aria-labelledby="camera-blink-tab" tabIndex={0} hidden={mode !== "camera"}>
          {mode === "camera" && (
            <CameraBlinkScanner
              key={`${brand}-${appliance}-${indicator}`}
              brand={brand}
              appliance={appliance}
              indicator={indicator}
              indicatorOptions={indicatorOptions}
              trackingKey={trackingKey}
            />
          )}
        </div>
      </div>
    </div>
  );
}
