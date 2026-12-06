import { describe, expect, it } from "vitest";
import {
  FLOWY_GRAVITY_PX_S2,
  FLOWY_MAX_TOSS_SPEED_PX_S,
  MAX_FLOWY_FRAME_DELTA_MS,
  clampFrameDelta,
  clampTossVelocity,
  createPhysicsState,
  dragPhysicsTo,
  getWalkPose,
  releasePhysics,
  stepPhysics,
} from "@/lib/mascot/physics-engine";

const viewport = { width: 400, height: 800 };

function makeState(overrides: Partial<Parameters<typeof createPhysicsState>[0]> = {}) {
  return createPhysicsState({
    viewport,
    x: 300,
    y: 700,
    width: 64,
    height: 70,
    ...overrides,
  });
}

describe("Flowy physics engine", () => {
  it("clamps invalid and long RAF deltas to the safe 33ms maximum", () => {
    expect(clampFrameDelta(16)).toBe(16);
    expect(clampFrameDelta(33.1)).toBe(MAX_FLOWY_FRAME_DELTA_MS);
    expect(clampFrameDelta(1_000)).toBe(33);
    expect(clampFrameDelta(-2)).toBe(0);
    expect(clampFrameDelta(Number.NaN)).toBe(0);
  });

  it("patrols horizontally with an alternating stride and bounces inside safe margins", () => {
    const starting = makeState({ x: 12, facing: "left" });
    const leftStep = stepPhysics(starting, 33, viewport).state;
    expect(leftStep.x).toBeGreaterThanOrEqual(12);
    expect(leftStep.facing).toBe("right");

    const rightStep = stepPhysics({ ...starting, x: 330, facing: "right" }, 33, viewport).state;
    expect(rightStep.x).toBeLessThanOrEqual(324);
    expect(rightStep.facing).toBe("left");

    const poseA = getWalkPose({ ...starting, walkCycle: 0.4 });
    const poseB = getWalkPose({ ...starting, walkCycle: 2.0 });
    expect(poseA.leftLegAngle).toBeCloseTo(-poseA.rightLegAngle);
    expect(poseB.leftLegAngle).toBeCloseTo(-poseB.rightLegAngle);
    expect(poseA.leftLegAngle).not.toBe(poseB.leftLegAngle);
    expect(starting.x).toBe(12); // stepping is pure and deterministic
  });

  it("uses a deterministic pause to look around during a long patrol", () => {
    const starting = { ...makeState(), roamElapsedMs: 7_185 };
    const result = stepPhysics(starting, 33, viewport).state;
    expect(result.pauseRemainingMs).toBe(650);
    expect(result.x).toBe(starting.x);
    const paused = stepPhysics(result, 33, viewport).state;
    expect(paused.pauseRemainingMs).toBe(617);
    expect(paused.x).toBe(result.x);
  });

  it("keeps a dragged Flowy within all safe viewport bounds", () => {
    const starting = makeState();
    const dragged = dragPhysicsTo(starting, -500, -200, 2_000, viewport);
    expect(dragged.mode).toBe("dragging");
    expect(dragged.x).toBe(12);
    expect(dragged.y).toBe(12);
    expect(dragged.vx).toBe(FLOWY_MAX_TOSS_SPEED_PX_S);
    expect(dragged.bodyTilt).toBeLessThanOrEqual(28);
  });

  it("clamps requested throw velocities to the fun, safe speed range", () => {
    expect(clampTossVelocity({ vx: 99_000, vy: -99_000 })).toEqual({
      vx: FLOWY_MAX_TOSS_SPEED_PX_S,
      vy: -FLOWY_MAX_TOSS_SPEED_PX_S,
    });
    expect(clampTossVelocity({ vx: Number.NaN, vy: Number.POSITIVE_INFINITY })).toEqual({ vx: 0, vy: 0 });
    const falling = releasePhysics(makeState(), { vx: -120, vy: -240 });
    expect(falling.mode).toBe("falling");
    expect(falling.vx).toBe(-120);
    expect(falling.vy).toBe(-240);
  });

  it("applies gravity and clamps long frame gaps before integration", () => {
    const grounded = makeState({ y: 220 });
    const state = releasePhysics({ ...grounded, floorGap: 30 }, { vx: 100, vy: 0 });
    const oneFrame = stepPhysics(state, 33, viewport).state;
    const clampedFrame = stepPhysics(state, 1_000, viewport).state;
    expect(oneFrame.vy).toBeCloseTo(FLOWY_GRAVITY_PX_S2 * 0.033);
    expect(oneFrame.y).toBeGreaterThan(state.y);
    expect(clampedFrame.y).toBeCloseTo(oneFrame.y);
    expect(clampedFrame.x).toBeCloseTo(oneFrame.x);
  });

  it("bounces off the side and ceiling with damped momentum", () => {
    const atRightEdge = makeState({ x: 324, y: 200 });
    const wallBounce = stepPhysics(
      releasePhysics(atRightEdge, { vx: 800, vy: 0 }),
      33,
      viewport,
    ).state;
    expect(wallBounce.x).toBe(324);
    expect(wallBounce.vx).toBeLessThan(0);
    expect(Math.abs(wallBounce.vx)).toBeLessThan(800);

    const atCeiling = makeState({ x: 160, y: 13 });
    const ceilingBounce = stepPhysics(
      releasePhysics(atCeiling, { vx: 0, vy: -700 }),
      33,
      viewport,
    ).state;
    expect(ceilingBounce.y).toBeGreaterThanOrEqual(12);
    expect(ceilingBounce.vy).toBeGreaterThan(0);
    expect(ceilingBounce.vy).toBeLessThan(700);
  });

  it("lands, returns to roaming and decays its squash-and-stretch pulse", () => {
    const floorState = makeState({ y: 700 });
    const lowDrop = releasePhysics({ ...floorState, y: 699, vy: 0 }, { vx: 0, vy: 40 });
    const impact = stepPhysics(lowDrop, 33, viewport);
    expect(impact.landed).toBe(true);
    expect(impact.state.mode).toBe("roaming");
    expect(impact.state.y).toBe(700);
    expect(impact.state.squashEnergy).toBe(1);

    const recovery = stepPhysics(impact.state, 33, viewport).state;
    expect(recovery.squashEnergy).toBeLessThan(1);
    const pose = getWalkPose({ ...impact.state, mode: "dragging" });
    expect(pose.leftArmAngle).toBeLessThan(0);
    expect(pose.leftLegAngle).toBeGreaterThan(0);
  });

  it("preserves the bottom safe gap when the viewport height changes", () => {
    const starting = makeState({ y: 700 });
    const resized = stepPhysics(starting, 0, { width: 400, height: 900 }).state;
    expect(resized.y).toBe(800);
    expect(resized.x).toBe(starting.x);
  });
});
