"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpenCheck, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { triageIndex } from "@/lib/search/triage-index";
import { getFlowyQuickActions } from "@/lib/mascot/flowy-quick-actions";
import { FLOWY_RESUME_EVENT, FLOWY_RESUME_STORAGE_KEY, readValidatedResumeProgress, type FlowyResumeProgress } from "@/lib/mascot/resume-tracker";
import { useFlowy } from "@/components/mascot/FlowyProvider";
import { FlowyTriageInput } from "@/components/mascot/FlowyTriageInput";

const DRAWER_ID = "flowy-helper-drawer";

export function FlowyDrawer() {
  const pathname = usePathname() ?? "/";
  const { isOpen, setOpen, isEmergencyPage } = useFlowy();
  const inputRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const [resume, setResume] = useState<FlowyResumeProgress | null>(null);
  const [actionMessage, setActionMessage] = useState("");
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
      document.querySelector<HTMLButtonElement>('[data-testid="flowy-launcher"]')?.focus();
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

  function copyTechnicianBrief(): void {
    const section = document.querySelector<HTMLElement>('section[aria-labelledby$="-technician-brief-title"]');
    const copyButton = section?.querySelector<HTMLButtonElement>("button");
    if (!copyButton) {
      setActionMessage("Complete the guided diagnosis to create a technician brief.");
      return;
    }
    copyButton.click();
    setActionMessage("Technician brief copy requested.");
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
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h2 id="flowy-drawer-title" className="text-base font-semibold">Flowy Helper</h2>
          <p id="flowy-drawer-description" className="mt-0.5 text-xs leading-5 text-ink-soft">Cited answers and shortcuts, right where you need them.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close Flowy Helper"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-canvas-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3" ref={inputRef}>
        {resumeTree && resume && (
          <article className="mb-4 rounded-xl border border-primary-300 bg-primary-50 p-3 text-start" data-testid="flowy-resume-card">
            <div className="flex items-start gap-2">
              <BookOpenCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary-700" />
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-primary-900">Resume your {resumeTree.brandLabel} {resumeTree.title} diagnosis</h3>
                <p className="mt-1 text-sm leading-5 text-primary-900">Your unfinished steps are saved on this device.</p>
                <Link
                  href={`${resumeTree.href}?resume=1`}
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-md bg-primary-700 px-3 font-semibold text-white hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                >
                  Resume diagnosis <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </article>
        )}

        <FlowyTriageInput />

        <nav aria-label="Flowy quick actions" className="mt-4 border-t border-line pt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Quick actions</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {actions.map((action) => action.kind === "link" ? (
              <Link
                key={action.id}
                href={action.href}
                onClick={() => setOpen(false)}
                data-testid={`flowy-quick-action-${action.id}`}
                className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-line bg-canvas-muted px-3 py-2 text-start text-sm font-medium text-ink hover:border-primary-400 hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                {action.label} <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              </Link>
            ) : (
              <button
                key={action.id}
                type="button"
                onClick={copyTechnicianBrief}
                data-testid={`flowy-quick-action-${action.id}`}
                className="inline-flex min-h-11 max-w-full items-center rounded-full border border-line bg-canvas-muted px-3 py-2 text-start text-sm font-medium text-ink hover:border-primary-400 hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                {action.label}
              </button>
            ))}
          </div>
          {actionMessage && <p role="status" className="mt-2 text-sm text-ink-soft">{actionMessage}</p>}
        </nav>
      </div>
    </section>
  );
}
