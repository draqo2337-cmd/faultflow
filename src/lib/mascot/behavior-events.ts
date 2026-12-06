import type { FlowyBehaviorAction } from "@/lib/mascot/behavior-machine";

export const FLOWY_BEHAVIOR_EVENT_NAME = "faultflow:flowy-behavior";

export function dispatchFlowyBehavior(action: FlowyBehaviorAction): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<FlowyBehaviorAction>(FLOWY_BEHAVIOR_EVENT_NAME, { detail: action }));
}

export function subscribeToFlowyBehavior(
  listener: (action: FlowyBehaviorAction) => void,
): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handleEvent = (event: Event) => {
    const action = (event as CustomEvent<FlowyBehaviorAction>).detail;
    if (action && typeof action.type === "string") listener(action);
  };
  window.addEventListener(FLOWY_BEHAVIOR_EVENT_NAME, handleEvent);
  return () => window.removeEventListener(FLOWY_BEHAVIOR_EVENT_NAME, handleEvent);
}
