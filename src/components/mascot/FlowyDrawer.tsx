"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpenCheck, Minimize2, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { FlowyCharacter } from "@/components/mascot/FlowyCharacter";
import { useFlowy } from "@/components/mascot/FlowyProvider";
import { FlowyTriageInput } from "@/components/mascot/FlowyTriageInput";
import { triageIndex } from "@/lib/search/triage-index";
import { getFlowyQuickActions } from "@/lib/mascot/flowy-quick-actions";
import { FLOWY_RESUME_EVENT, FLOWY_RESUME_STORAGE_KEY, readValidatedResumeProgress, type FlowyResumeProgress } from "@/lib/mascot/resume-tracker";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  getFlowyThemeOptOutServerSnapshot,
  isFlowyThemeOptedOut,
  setFlowyThemeOptOut,
  subscribeToFlowyThemeOptOut,
} from "@/lib/theme/theme-ripple";

const DRAWER_ID = "flowy-helper-drawer";

export function FlowyDrawer() {
  const pathname = usePathname() ?? "/";
  const { t } = useI18n();
  const { isOpen, setOpen, isEmergencyPage, toggleSnooze, mood, prop, safetyMode } = useFlowy();
  const inputRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const [resume, setResume] = useState<FlowyResumeProgress | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const themeOptOut = useSyncExternalStore(
    subscribeToFlowyThemeOptOut,
    isFlowyThemeOptedOut,
    getFlowyThemeOptOutServerSnapshot,
  );
  const resumeTree = resume ? triageIndex.trees.find((tree) => tree.id === resume.treeId) : undefined;
  const actions = getFlowyQuickActions(pathname);

  useEffect(() => {
    const updateResume = () => setResume(readValidatedResumeProgress());
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === FLOWY_RESUME_STORAGE_KEY) updateResume();
    };
    updateResume();
    window.addEventListener(FLOWY_RESUME_EVENT, updateResume);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(FLOWY_RESUME_EVENT, updateResume);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
      inputRef.current?.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    if (wasOpen.current) {
      document.querySelector<HTMLButtonElement>(
        '[data-testid="flowy-launcher"], [data-testid="flowy-wake-chip"]',
      )?.focus();
      wasOpen.current = false;
      setActionMessage("");
    }
  }, [isOpen]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  }

  function restFlowy(): void {
    setOpen(false);
    toggleSnooze();
  }

  function copyTechnicianBrief(): void {
    const section = document.querySelector<HTMLElement>('section[aria-labelledby$="-technician-brief-title"]');
    const copyButton = section?.querySelector<HTMLButtonElement>("button");
    if (!copyButton) {
      setActionMessage(t("flowy.briefUnavailable"));
      return;
    }
    copyButton.click();
    setActionMessage(t("flowy.briefCopyRequested"));
    setOpen(false);
  }

  if (!isOpen || isEmergencyPage) return null;

  return (
    <section
      id={DRAWER_ID}
      role="dialog"
      aria-modal="false"
      aria-labelledby="flowy-drawer-title"
      aria-describedby="flowy-drawer-description"
      data-testid="flowy-helper-drawer"
      onKeyDown={onKeyDown}
      className="flowy-drawer pointer-events-auto absolute bottom-[calc(100%+0.75rem)] end-0 z-[61] flex max-h-[min(75svh,42rem)] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-canvas text-ink shadow-2xl"
      style={{ pointerEvents: "auto" }}
    >
      <header className="group/flowy-header flex shrink-0 items-start justify-between gap-2 border-b border-line px-3 py-2 sm:gap-3 sm:px-4 sm:py-3">
        <div className="flex min-w-0 items-center gap-2">
          <FlowyCharacter
            mood={safetyMode ? "serious" : mood}
            prop={safetyMode ? "goggles" : prop}
            size="sm"
            decorative
            className="h-10 w-10 shrink-0 sm:hidden"
          />
          <div className="min-w-0">
            <h2 id="flowy-drawer-title" className="text-base font-semibold">{t("flowy.helperTitle")}</h2>
            <p id="flowy-drawer-description" className="mt-0.5 text-xs leading-5 text-ink-soft">{t("flowy.helperDescription")}</p>
            <p className="mt-1 text-xs leading-4 text-ink-soft">{t("flowy.mascotHint")}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={restFlowy}
            aria-label={t("flowy.minimize")}
            title={t("flowy.minimize")}
            data-testid="flowy-minimize"
            className="inline-flex min-h-12 min-w-12 items-center justify-center gap-1 rounded-full px-2 text-ink-soft hover:bg-canvas-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:h-8 sm:min-h-8 sm:w-8 sm:min-w-8 sm:px-0 sm:opacity-70 sm:group-hover/flowy-header:opacity-100 sm:group-focus-within/flowy-header:opacity-100"
          >
            <Minimize2 aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="text-xs sm:sr-only">{t("flowy.minimize")}</span>
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("flowy.closeHelper")}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-canvas-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3" ref={inputRef}>
        {resumeTree && resume && (
          <article className="mb-4 rounded-xl border border-primary-300 bg-primary-50 p-3 text-start" data-testid="flowy-resume-card">
            <div className="flex items-start gap-2">
              <BookOpenCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary-700" />
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-primary-900">{t("flowy.resumeTitle", { brand: resumeTree.brandLabel, issue: resumeTree.title })}</h3>
                <p className="mt-1 text-sm leading-5 text-primary-900">{t("flowy.resumeSaved")}</p>
                <Link
                  href={`${resumeTree.href}?resume=1`}
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-md bg-action px-3 font-semibold text-white hover:bg-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                >
                  {t("flowy.resumeDiagnosis")} <ArrowUpRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </article>
        )}

        <FlowyTriageInput />

        <nav aria-label={t("flowy.quickActions")} className="mt-4 border-t border-line pt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{t("flowy.quickActions")}</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {actions.map((action) => action.kind === "link" ? (
              <Link
                key={action.id}
                href={action.href}
                onClick={() => setOpen(false)}
                data-testid={`flowy-quick-action-${action.id}`}
                className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-line bg-canvas-muted px-3 py-2 text-start text-sm font-medium text-ink hover:border-primary-400 hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                {t(action.labelKey)} <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" />
              </Link>
            ) : (
              <button
                key={action.id}
                type="button"
                onClick={copyTechnicianBrief}
                data-testid={`flowy-quick-action-${action.id}`}
                className="inline-flex min-h-11 max-w-full items-center rounded-full border border-line bg-canvas-muted px-3 py-2 text-start text-sm font-medium text-ink hover:border-primary-400 hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                {t(action.labelKey)}
              </button>
            ))}
          </div>
          {actionMessage && <p role="status" className="mt-2 text-sm text-ink-soft">{actionMessage}</p>}
        </nav>
        <fieldset className="mt-4 border-t border-line pt-3">
          <legend className="sr-only">{t("flowy.themePreferences")}</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-1 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={themeOptOut}
              onChange={(event) => setFlowyThemeOptOut(event.currentTarget.checked)}
              className="h-5 w-5 shrink-0 accent-primary-700"
              data-testid="flowy-theme-opt-out"
            />
            <span>{t("flowy.noThemeTouch")}</span>
          </label>
        </fieldset>
      </div>
    </section>
  );
}
