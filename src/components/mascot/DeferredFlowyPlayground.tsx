"use client";

import { lazy, Suspense, useEffect, useState } from "react";

const LazyFlowyPlayground = lazy(() =>
  import("@/components/mascot/FlowyPlayground").then((module) => ({ default: module.FlowyPlayground })),
);

export const FLOWY_PLAYGROUND_IDLE_DELAY_MS = 1_200;

/** Keep the physics/idle animation chunk out of the first page hydration work. */
export function DeferredFlowyPlayground() {
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    let idleId: number | undefined;
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const cleanup = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      window.removeEventListener("pointerdown", activate);
      window.removeEventListener("keydown", activate);
      window.removeEventListener("touchstart", activate);
    };
    const activate = () => {
      cleanup();
      setShouldMount(true);
    };

    window.addEventListener("pointerdown", activate, { once: true, passive: true });
    window.addEventListener("touchstart", activate, { once: true, passive: true });
    window.addEventListener("keydown", activate, { once: true });

    if (idleWindow.requestIdleCallback) {
      idleId = idleWindow.requestIdleCallback(activate, { timeout: FLOWY_PLAYGROUND_IDLE_DELAY_MS });
    } else {
      timer = window.setTimeout(activate, FLOWY_PLAYGROUND_IDLE_DELAY_MS);
    }

    return cleanup;
  }, []);

  if (!shouldMount) return null;
  return (
    <Suspense fallback={null}>
      <LazyFlowyPlayground />
    </Suspense>
  );
}
