export const MAX_FLOWY_FRAME_DELTA_MS = 33;
export const FLOWY_SAFE_MARGIN_PX = 12;
export const FLOWY_TOP_MARGIN_PX = 12;
export const FLOWY_GRAVITY_PX_S2 = 1_850;
export const FLOWY_MAX_TOSS_SPEED_PX_S = 900;

export type FlowyMotionMode = "roaming" | "dragging" | "falling";
export type FlowyFacing = "left" | "right";

export interface PhysicsViewport {
  width: number;
  height: number;
}

export interface FlowyPhysicsState {
  /** Top-left of Flowy's visual SVG bounds in viewport coordinates. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  /** Preserves the stage's safe-area/bottom-dock gap across viewport resizes. */
  floorGap: number;
  walkCycle: number;
  facing: FlowyFacing;
  mode: FlowyMotionMode;
  bodyTilt: number;
  squashEnergy: number;
  roamElapsedMs: number;
  pauseRemainingMs: number;
}

export interface PhysicsStepResult {
  state: FlowyPhysicsState;
  landed: boolean;
}

export interface TossVelocity {
  vx: number;
  vy: number;
}

const MIN_BOUNCE_SPEED_PX_S = 145;
const WALL_RESTITUTION = 0.56;
const CEILING_RESTITUTION = 0.34;
const FLOOR_RESTITUTION = 0.28;
const ROAM_SPEED_PX_S = 43;
const ROAM_PAUSE_INTERVAL_MS = 7_200;
const ROAM_PAUSE_DURATION_MS = 650;
const SQUASH_DECAY_PER_SECOND = 4.5;
const MAX_BODY_TILT_DEG = 28;
const MIN_X = FLOWY_SAFE_MARGIN_PX;
const MIN_Y = FLOWY_TOP_MARGIN_PX;
const TAU = Math.PI * 2;

function finite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function horizontalBounds(width: number, characterWidth: number): { left: number; right: number } {
  const left = Math.min(MIN_X, Math.max(0, width - characterWidth));
  const right = Math.max(left, width - characterWidth - FLOWY_SAFE_MARGIN_PX);
  return { left, right };
}

function floorFor(state: FlowyPhysicsState, viewport: PhysicsViewport): number {
  return Math.max(MIN_Y, viewport.height - state.height - state.floorGap);
}

function normalizedCycle(cycle: number): number {
  const wrapped = cycle % TAU;
  return wrapped < 0 ? wrapped + TAU : wrapped;
}

/** Converts arbitrary RAF gaps into a stable 0–33ms simulation step. */
export function clampFrameDelta(deltaMs: number): number {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return 0;
  return Math.min(deltaMs, MAX_FLOWY_FRAME_DELTA_MS);
}

export function clampTossVelocity(velocity: TossVelocity): TossVelocity {
  return {
    vx: clamp(finite(velocity.vx), -FLOWY_MAX_TOSS_SPEED_PX_S, FLOWY_MAX_TOSS_SPEED_PX_S),
    vy: clamp(finite(velocity.vy), -FLOWY_MAX_TOSS_SPEED_PX_S, FLOWY_MAX_TOSS_SPEED_PX_S),
  };
}

export function createPhysicsState(input: {
  viewport: PhysicsViewport;
  x: number;
  y: number;
  width: number;
  height: number;
  facing?: FlowyFacing;
}): FlowyPhysicsState {
  const viewportWidth = Math.max(0, finite(input.viewport.width));
  const viewportHeight = Math.max(0, finite(input.viewport.height));
  const width = Math.max(1, finite(input.width, 64));
  const height = Math.max(1, finite(input.height, 70));
  const bounds = horizontalBounds(viewportWidth, width);
  const floorGap = Math.max(0, viewportHeight - finite(input.y) - height);
  const floorY = Math.max(MIN_Y, viewportHeight - height - floorGap);

  return {
    x: clamp(finite(input.x, bounds.right), bounds.left, bounds.right),
    y: clamp(finite(input.y, floorY), MIN_Y, floorY),
    vx: 0,
    vy: 0,
    width,
    height,
    floorGap,
    walkCycle: 0,
    facing: input.facing ?? "left",
    mode: "roaming",
    bodyTilt: 0,
    squashEnergy: 0,
    roamElapsedMs: 0,
    pauseRemainingMs: 0,
  };
}

/** Advances one deterministic simulation step; it never mutates its input. */
export function stepPhysics(
  previous: FlowyPhysicsState,
  deltaMs: number,
  viewport: PhysicsViewport,
): PhysicsStepResult {
  const dtMs = clampFrameDelta(deltaMs);
  const dt = dtMs / 1_000;
  const bounds = horizontalBounds(Math.max(0, finite(viewport.width)), previous.width);
  const floorY = floorFor(previous, { width: viewport.width, height: Math.max(0, finite(viewport.height)) });
  const state: FlowyPhysicsState = {
    ...previous,
    x: clamp(finite(previous.x, bounds.right), bounds.left, bounds.right),
    y: clamp(finite(previous.y, floorY), MIN_Y, floorY),
    walkCycle: normalizedCycle(finite(previous.walkCycle)),
    squashEnergy: clamp(finite(previous.squashEnergy), 0, 1),
  };
  let landed = false;

  state.squashEnergy = Math.max(0, state.squashEnergy - dt * SQUASH_DECAY_PER_SECOND);

  if (state.mode === "roaming") {
    state.y = floorY;
    if (dtMs > 0) {
      if (state.pauseRemainingMs > 0) {
        state.pauseRemainingMs = Math.max(0, state.pauseRemainingMs - dtMs);
        state.bodyTilt = 0;
      } else {
        state.roamElapsedMs += dtMs;
        if (state.roamElapsedMs >= ROAM_PAUSE_INTERVAL_MS) {
          state.roamElapsedMs = 0;
          state.pauseRemainingMs = ROAM_PAUSE_DURATION_MS;
          state.bodyTilt = 0;
        } else {
          const direction = state.facing === "left" ? -1 : 1;
          state.x += direction * ROAM_SPEED_PX_S * dt;
          if (state.x <= bounds.left) {
            state.x = bounds.left;
            state.facing = "right";
          } else if (state.x >= bounds.right) {
            state.x = bounds.right;
            state.facing = "left";
          }
          state.walkCycle = normalizedCycle(state.walkCycle + dt * 8.4);
          state.bodyTilt = state.facing === "left" ? -3.5 : 3.5;
        }
      }
    }
  } else if (state.mode === "falling" && dt > 0) {
    state.vy = finite(state.vy) + FLOWY_GRAVITY_PX_S2 * dt;
    state.x += finite(state.vx) * dt;
    state.y += state.vy * dt;
    state.vx *= Math.exp(-0.12 * dt);
    state.bodyTilt = clamp(state.vx * 0.018, -MAX_BODY_TILT_DEG, MAX_BODY_TILT_DEG);
    if (Math.abs(state.vx) > 3) state.facing = state.vx < 0 ? "left" : "right";

    if (state.x <= bounds.left) {
      state.x = bounds.left;
      state.vx = Math.abs(state.vx) * WALL_RESTITUTION;
    } else if (state.x >= bounds.right) {
      state.x = bounds.right;
      state.vx = -Math.abs(state.vx) * WALL_RESTITUTION;
    }

    if (state.y < MIN_Y) {
      state.y = MIN_Y;
      state.vy = Math.abs(state.vy) * CEILING_RESTITUTION;
    }

    if (state.y >= floorY) {
      state.y = floorY;
      if (Math.abs(state.vy) > MIN_BOUNCE_SPEED_PX_S) {
        state.vy = -Math.abs(state.vy) * FLOOR_RESTITUTION;
        state.squashEnergy = Math.max(state.squashEnergy, 0.62);
      } else {
        state.mode = "roaming";
        state.vy = 0;
        state.vx *= 0.2;
        state.squashEnergy = 1;
        state.pauseRemainingMs = 160;
        landed = true;
      }
    }
  }

  state.squashEnergy = clamp(state.squashEnergy, 0, 1);
  return { state, landed };
}

/** Pins the robot beneath a held pointer while keeping it inside the safe viewport. */
export function dragPhysicsTo(
  previous: FlowyPhysicsState,
  x: number,
  y: number,
  horizontalSpeedPxS: number,
  viewport: PhysicsViewport,
): FlowyPhysicsState {
  const bounds = horizontalBounds(Math.max(0, finite(viewport.width)), previous.width);
  const floorY = floorFor(previous, { width: viewport.width, height: Math.max(0, finite(viewport.height)) });
  return {
    ...previous,
    x: clamp(finite(x, previous.x), bounds.left, bounds.right),
    y: clamp(finite(y, previous.y), MIN_Y, floorY),
    vx: clamp(finite(horizontalSpeedPxS), -FLOWY_MAX_TOSS_SPEED_PX_S, FLOWY_MAX_TOSS_SPEED_PX_S),
    vy: 0,
    mode: "dragging",
    bodyTilt: clamp(finite(horizontalSpeedPxS) * 0.025, -MAX_BODY_TILT_DEG, MAX_BODY_TILT_DEG),
    squashEnergy: 0,
  };
}

/** Releases a dragged Flowy with a bounded, screen-space throw velocity. */
export function releasePhysics(
  previous: FlowyPhysicsState,
  requestedVelocity: TossVelocity,
): FlowyPhysicsState {
  const velocity = clampTossVelocity(requestedVelocity);
  return {
    ...previous,
    vx: velocity.vx,
    vy: velocity.vy,
    mode: "falling",
    bodyTilt: clamp(velocity.vx * 0.018, -MAX_BODY_TILT_DEG, MAX_BODY_TILT_DEG),
  };
}

export function getWalkPose(state: FlowyPhysicsState): {
  leftLegAngle: number;
  rightLegAngle: number;
  leftArmAngle: number;
  rightArmAngle: number;
} {
  const stride = Math.sin(state.walkCycle) * 22;
  if (state.mode === "dragging") {
    const swing = Math.sin(state.walkCycle * 1.8) * 11;
    return {
      leftLegAngle: 23 + swing,
      rightLegAngle: -19 - swing,
      leftArmAngle: -38 + swing * 1.4,
      rightArmAngle: -38 - swing * 1.4,
    };
  }
  if (state.mode === "falling") {
    const dangle = Math.sin(state.walkCycle * 1.5) * 14;
    return {
      leftLegAngle: 16 + dangle,
      rightLegAngle: -16 - dangle,
      leftArmAngle: -22 + dangle,
      rightArmAngle: -22 - dangle,
    };
  }
  const amount = state.pauseRemainingMs > 0 ? 0 : stride;
  return {
    leftLegAngle: amount,
    rightLegAngle: -amount,
    leftArmAngle: -amount * 0.52,
    rightArmAngle: amount * 0.52,
  };
}
