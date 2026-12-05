"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "faultflow:privacy-notice-dismissed:v1";
const listeners = new Set<() => void>();
let sessionDismissed = false;

function getSnapshot(): boolean {
  if (sessionDismissed) return true;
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
  if (dismissed) return null;

  function dismiss() {
    sessionDismissed = true;
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // The notice can still be dismissed for the current render if storage is unavailable.
    }
    for (const listener of listeners) listener();
  }

  return (
    <aside aria-label="Privacy notice" className="border-b border-line bg-canvas-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm sm:px-6">
        <p className="max-w-4xl leading-6 text-ink-soft">
          FaultFlow uses a first-party cookie to help prevent repeat vote reports and local storage for your preferences. Read the{" "}
          <Link href="/privacy-policy" className="font-semibold text-primary-700 underline underline-offset-2 hover:text-primary-800">privacy policy</Link>.
        </p>
        <button type="button" onClick={dismiss} className="inline-flex min-h-10 shrink-0 items-center rounded-md border border-line bg-canvas px-3 font-medium text-ink hover:border-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
          Dismiss
        </button>
      </div>
    </aside>
  );
}
