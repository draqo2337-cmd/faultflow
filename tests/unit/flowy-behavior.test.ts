import { describe, expect, it } from "vitest";
import {
  advanceFlowyBehavior,
  FLOWY_FORGIVEN_DURATION_MS,
  FLOWY_GRUMPY_RECOVERY_MS,
  FLOWY_HEAD_PAT_WINDOW_MS,
  FLOWY_SKIT_DURATION_MS,
  FLOWY_SKIT_KINDS,
  FLOWY_SULK_DURATION_MS,
  FLOWY_THINKING_DURATION_MS,
  INITIAL_FLOWY_BEHAVIOR_STATE,
  isFlowyThinkingBulbReady,
  nextFlowySkit,
  trackFlowyHeadPat,
  transitionFlowyBehavior,
} from "@/lib/mascot/behavior-machine";
import type { HeadPatTracker } from "@/lib/mascot/behavior-machine";

function reachSulking(x = 170) {
  const recovering = transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, {
    type: "tossed",
    x,
    viewportWidth: 375,
    characterWidth: 64,
  });
  const stomping = advanceFlowyBehavior(recovering, FLOWY_GRUMPY_RECOVERY_MS);
  return transitionFlowyBehavior(stomping, { type: "corner-reached" });
}

describe("Flowy behavior machine", () => {
  it("chooses the nearest safe corner after a throw, including narrow viewports", () => {
    const left = transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, {
      type: "tossed", x: 40, viewportWidth: 375, characterWidth: 64,
    });
    const right = transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, {
      type: "tossed", x: 280, viewportWidth: 375, characterWidth: 64,
    });
    const narrow = transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, {
      type: "tossed", x: 5, viewportWidth: 52, characterWidth: 64,
    });

    expect(left).toMatchObject({ mode: "recovering", targetX: 12 });
    expect(right).toMatchObject({ mode: "recovering", targetX: 299 });
    expect(narrow.targetX).toBeGreaterThanOrEqual(0);
    expect(narrow.targetX).toBeLessThanOrEqual(52);
  });

  it("recovers, stomps to the corner, sulks for 10–14 seconds, then sighs back to exploring", () => {
    const recovering = transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, {
      type: "tossed", x: 140, viewportWidth: 375, characterWidth: 64,
    });
    expect(advanceFlowyBehavior(recovering, FLOWY_GRUMPY_RECOVERY_MS - 1).mode).toBe("recovering");

    const stomping = advanceFlowyBehavior(recovering, FLOWY_GRUMPY_RECOVERY_MS);
    expect(stomping.mode).toBe("stomping");
    const sulking = transitionFlowyBehavior(stomping, { type: "corner-reached" });
    expect(sulking.mode).toBe("sulking");
    expect(advanceFlowyBehavior(sulking, FLOWY_SULK_DURATION_MS - 1).mode).toBe("sulking");
    expect(advanceFlowyBehavior(sulking, FLOWY_SULK_DURATION_MS)).toMatchObject({ mode: "exploring", targetX: null });
    expect(FLOWY_SULK_DURATION_MS).toBeGreaterThanOrEqual(10_000);
    expect(FLOWY_SULK_DURATION_MS).toBeLessThanOrEqual(14_000);
  });

  it("accepts an apology during sulking and returns to exploring after the forgiveness beat", () => {
    const sulking = reachSulking();
    const forgiven = transitionFlowyBehavior(sulking, { type: "apologize" });
    expect(forgiven.mode).toBe("forgiven");
    expect(transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, { type: "apologize" })).toBe(INITIAL_FLOWY_BEHAVIOR_STATE);
    expect(advanceFlowyBehavior(forgiven, FLOWY_FORGIVEN_DURATION_MS)).toMatchObject({ mode: "exploring" });
  });

  it("forgives a gentle pet while idle or sulking, but not while being thrown or stomping", () => {
    expect(transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, { type: "pet" }).mode).toBe("forgiven");
    expect(transitionFlowyBehavior(reachSulking(), { type: "pet" }).mode).toBe("forgiven");
    const stomping = advanceFlowyBehavior(transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, {
      type: "tossed", x: 80, viewportWidth: 375, characterWidth: 64,
    }), FLOWY_GRUMPY_RECOVERY_MS);
    expect(transitionFlowyBehavior(stomping, { type: "pet" })).toBe(stomping);
  });

  it("shows the thinking bulb after two seconds and exits thinking on blur", () => {
    const thinking = transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, { type: "thinking-start" });
    expect(isFlowyThinkingBulbReady(thinking)).toBe(false);
    expect(isFlowyThinkingBulbReady(advanceFlowyBehavior(thinking, 1_999))).toBe(false);
    expect(isFlowyThinkingBulbReady(advanceFlowyBehavior(thinking, 2_000))).toBe(true);
    const typing = advanceFlowyBehavior(thinking, 1_400);
    expect(transitionFlowyBehavior(typing, { type: "thinking-start" })).toEqual(typing);
    expect(isFlowyThinkingBulbReady(advanceFlowyBehavior(typing, 600))).toBe(true);
    expect(advanceFlowyBehavior(thinking, FLOWY_THINKING_DURATION_MS).mode).toBe("exploring");
    expect(transitionFlowyBehavior(thinking, { type: "thinking-stop" }).mode).toBe("exploring");
    expect(transitionFlowyBehavior(reachSulking(), { type: "thinking-start" }).mode).toBe("sulking");
  });

  it("supports a 45-second nap state and wakes on activity without changing other states", () => {
    const nap = transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, { type: "nap" });
    expect(nap.mode).toBe("napping");
    expect(advanceFlowyBehavior(nap, 45_000).mode).toBe("napping");
    expect(transitionFlowyBehavior(nap, { type: "activity" }).mode).toBe("exploring");
    expect(transitionFlowyBehavior(nap, { type: "wake" }).mode).toBe("exploring");
    expect(transitionFlowyBehavior(reachSulking(), { type: "activity" }).mode).toBe("sulking");
  });

  it("rotates through the five specified desktop skits deterministically", () => {
    expect(Array.from({ length: FLOWY_SKIT_KINDS.length }, (_, index) => nextFlowySkit(index))).toEqual([
      "fridge", "spark", "oil", "music", "wrench",
    ]);
    expect(nextFlowySkit(FLOWY_SKIT_KINDS.length)).toBe("fridge");
    const skit = transitionFlowyBehavior(INITIAL_FLOWY_BEHAVIOR_STATE, { type: "skit-start", skit: "music" });
    expect(skit).toMatchObject({ mode: "skit", activeSkit: "music" });
    expect(advanceFlowyBehavior(skit, FLOWY_SKIT_DURATION_MS).mode).toBe("exploring");
    expect(transitionFlowyBehavior(skit, { type: "activity" }).mode).toBe("exploring");
  });

  it("detects three gentle direction reversals over the head within 1.5 seconds", () => {
    let tracker: HeadPatTracker | null = null;
    const points = [
      [10, 200], [24, 450], [10, 700], [24, 950], [10, 1_200],
    ] as const;
    let triggered = false;
    for (const [x, at] of points) {
      const result = trackFlowyHeadPat(tracker, { x, y: 20, at, insideHead: true });
      tracker = result.tracker;
      triggered ||= result.triggered;
    }
    expect(triggered).toBe(true);
    expect(FLOWY_HEAD_PAT_WINDOW_MS).toBe(1_500);
  });

  it("requires the complete reversal sequence to stay in-window, inside the head, and gentle", () => {
    let tracker: HeadPatTracker | null = trackFlowyHeadPat(null, { x: 10, y: 20, at: 0, insideHead: true }).tracker;
    tracker = trackFlowyHeadPat(tracker, { x: 20, y: 20, at: 300, insideHead: true }).tracker;
    tracker = trackFlowyHeadPat(tracker, { x: 10, y: 20, at: 600, insideHead: true }).tracker;
    const timedOut = trackFlowyHeadPat(tracker, { x: 20, y: 20, at: 1_600, insideHead: true });
    expect(timedOut.triggered).toBe(false);
    expect(timedOut.tracker?.reversals).toBe(0);

    const outside = trackFlowyHeadPat(timedOut.tracker, { x: 10, y: 20, at: 1_700, insideHead: false });
    expect(outside).toEqual({ tracker: null, triggered: false });

    const fastTracker: HeadPatTracker | null = trackFlowyHeadPat(null, { x: 10, y: 20, at: 0, insideHead: true }).tracker;
    const tooFast = trackFlowyHeadPat(fastTracker, { x: 30, y: 20, at: 5, insideHead: true });
    expect(tooFast.triggered).toBe(false);
    expect(tooFast.tracker?.reversals).toBe(0);
  });
});
