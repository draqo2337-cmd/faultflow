import { FLOWY_SAFE_MARGIN_PX } from "@/lib/mascot/physics-engine";

export const FLOWY_GRUMPY_RECOVERY_MS = 560;
export const FLOWY_SULK_DURATION_MS = 12_000;
export const FLOWY_FORGIVEN_DURATION_MS = 2_300;
export const FLOWY_SKIT_DURATION_MS = 5_600;
export const FLOWY_THINKING_BULB_DELAY_MS = 2_000;
export const FLOWY_THINKING_DURATION_MS = 4_000;
export const FLOWY_HEAD_PAT_WINDOW_MS = 1_500;
export const FLOWY_SKIT_KINDS = ["fridge", "spark", "oil", "music", "wrench"] as const;

export type FlowySkitKind = (typeof FLOWY_SKIT_KINDS)[number];
export type FlowyBehaviorMode =
  | "exploring"
  | "recovering"
  | "stomping"
  | "sulking"
  | "forgiven"
  | "thinking"
  | "napping"
  | "skit";

export interface FlowyBehaviorState {
  mode: FlowyBehaviorMode;
  elapsedMs: number;
  targetX: number | null;
  activeSkit: FlowySkitKind | null;
}

export type FlowyBehaviorAction =
  | { type: "tossed"; x: number; viewportWidth: number; characterWidth: number }
  | { type: "corner-reached" }
  | { type: "pet" }
  | { type: "apologize" }
  | { type: "thinking-start" }
  | { type: "thinking-stop" }
  | { type: "nap" }
  | { type: "wake" }
  | { type: "activity" }
  | { type: "skit-start"; skit: FlowySkitKind }
  | { type: "skit-end" };

export interface HeadPatTracker {
  x: number;
  y: number;
  at: number;
  startedAt: number;
  direction: -1 | 0 | 1;
  reversals: number;
}

export interface HeadPatSample {
  x: number;
  y: number;
  at: number;
  insideHead: boolean;
}

export const INITIAL_FLOWY_BEHAVIOR_STATE: FlowyBehaviorState = {
  mode: "exploring",
  elapsedMs: 0,
  targetX: null,
  activeSkit: null,
};

const EMPTY_HEAD_PAT: HeadPatTracker | null = null;
const MAX_GENTLE_POINTER_SPEED_PX_S = 720;
const MIN_DIRECTION_DELTA_PX = 2;

function finite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

function resetMode(mode: FlowyBehaviorMode): FlowyBehaviorState {
  return { mode, elapsedMs: 0, targetX: null, activeSkit: null };
}

function nearestSafeCorner(x: number, viewportWidth: number, characterWidth: number): number {
  const width = Math.max(0, finite(viewportWidth));
  const robotWidth = Math.max(1, finite(characterWidth, 64));
  const left = Math.min(FLOWY_SAFE_MARGIN_PX, Math.max(0, width - robotWidth));
  const right = Math.max(left, width - robotWidth - FLOWY_SAFE_MARGIN_PX);
  return Math.abs(finite(x) - left) <= Math.abs(right - finite(x)) ? left : right;
}

/** Applies a discrete behavior event without mutating the previous state. */
export function transitionFlowyBehavior(
  previous: FlowyBehaviorState,
  action: FlowyBehaviorAction,
): FlowyBehaviorState {
  switch (action.type) {
    case "tossed":
      return {
        mode: "recovering",
        elapsedMs: 0,
        targetX: nearestSafeCorner(action.x, action.viewportWidth, action.characterWidth),
        activeSkit: null,
      };
    case "corner-reached":
      return previous.mode === "stomping" ? resetMode("sulking") : previous;
    case "pet":
      return previous.mode === "exploring" || previous.mode === "thinking" || previous.mode === "sulking"
        ? resetMode("forgiven")
        : previous;
    case "apologize":
      return previous.mode === "sulking" ? resetMode("forgiven") : previous;
    case "thinking-start":
      return previous.mode === "exploring" ? resetMode("thinking") : previous;
    case "thinking-stop":
      return previous.mode === "thinking" ? resetMode("exploring") : previous;
    case "nap":
      return previous.mode === "exploring" ? resetMode("napping") : previous;
    case "wake":
      return previous.mode === "napping" ? resetMode("exploring") : previous;
    case "activity":
      return previous.mode === "napping" || previous.mode === "skit" ? resetMode("exploring") : previous;
    case "skit-start":
      return previous.mode === "exploring"
        ? { mode: "skit", elapsedMs: 0, targetX: null, activeSkit: action.skit }
        : previous;
    case "skit-end":
      return previous.mode === "skit" ? resetMode("exploring") : previous;
  }
}

/** Advances only behavior clocks; physics and rendering remain owned by the playground. */
export function advanceFlowyBehavior(
  previous: FlowyBehaviorState,
  deltaMs: number,
): FlowyBehaviorState {
  let state = previous;
  let remaining = Math.max(0, finite(deltaMs));
  let transitions = 0;

  while (remaining > 0 && transitions < 4) {
    const duration = state.mode === "recovering"
      ? FLOWY_GRUMPY_RECOVERY_MS
      : state.mode === "sulking"
        ? FLOWY_SULK_DURATION_MS
        : state.mode === "forgiven"
          ? FLOWY_FORGIVEN_DURATION_MS
          : state.mode === "thinking"
            ? FLOWY_THINKING_DURATION_MS
            : state.mode === "skit"
              ? FLOWY_SKIT_DURATION_MS
              : null;
    if (duration === null) {
      state = { ...state, elapsedMs: state.elapsedMs + remaining };
      break;
    }

    const toBoundary = Math.max(0, duration - state.elapsedMs);
    if (remaining < toBoundary) {
      state = { ...state, elapsedMs: state.elapsedMs + remaining };
      break;
    }

    remaining -= toBoundary;
    const nextMode = state.mode === "recovering"
      ? "stomping"
      : state.mode === "sulking" || state.mode === "forgiven" || state.mode === "thinking" || state.mode === "skit"
        ? "exploring"
        : state.mode;
    state = resetMode(nextMode);
    transitions += 1;
  }

  return state;
}

export function isFlowyThinkingBulbReady(state: FlowyBehaviorState): boolean {
  return state.mode === "thinking" && state.elapsedMs >= FLOWY_THINKING_BULB_DELAY_MS;
}

export function nextFlowySkit(index: number): FlowySkitKind {
  const normalized = Number.isFinite(index) ? Math.abs(Math.trunc(index)) : 0;
  return FLOWY_SKIT_KINDS[normalized % FLOWY_SKIT_KINDS.length];
}

/**
 * Counts gentle horizontal direction reversals while the pointer remains over
 * Flowy's head. Three reversals within 1.5 seconds make one forgiving pet.
 */
export function trackFlowyHeadPat(
  previous: HeadPatTracker | null,
  sample: HeadPatSample,
): { tracker: HeadPatTracker | null; triggered: boolean } {
  if (!sample.insideHead || !Number.isFinite(sample.x) || !Number.isFinite(sample.y) || !Number.isFinite(sample.at)) {
    return { tracker: EMPTY_HEAD_PAT, triggered: false };
  }

  const current: HeadPatTracker = {
    x: sample.x,
    y: sample.y,
    at: sample.at,
    startedAt: previous?.startedAt ?? sample.at,
    direction: 0,
    reversals: 0,
  };
  if (!previous || sample.at <= previous.at || sample.at - previous.startedAt > FLOWY_HEAD_PAT_WINDOW_MS) {
    return { tracker: { ...current, startedAt: sample.at }, triggered: false };
  }

  const dx = sample.x - previous.x;
  const dy = sample.y - previous.y;
  const durationMs = sample.at - previous.at;
  const speed = Math.hypot(dx, dy) * 1_000 / durationMs;
  if (speed > MAX_GENTLE_POINTER_SPEED_PX_S) return { tracker: current, triggered: false };

  const direction = Math.abs(dx) >= MIN_DIRECTION_DELTA_PX
    ? Math.sign(dx) as -1 | 1
    : previous.direction;
  const reversals = direction !== 0 && previous.direction !== 0 && direction !== previous.direction
    ? previous.reversals + 1
    : previous.reversals;

  if (reversals >= 3) return { tracker: EMPTY_HEAD_PAT, triggered: true };
  return {
    tracker: { ...current, direction, reversals },
    triggered: false,
  };
}
