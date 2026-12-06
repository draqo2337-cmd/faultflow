export const FLOWY_EMOTIONS = [
  "idle",
  "happy",
  "surprised",
  "serious",
  "sleepy",
  "detective",
  "dizzy",
  "celebrate",
  "flashlight",
  "curious",
  "blink",
  "squint_blinded",
  "cool_sunglasses",
  "panic_drag",
  "dizzy_splat",
  "grumpy_angry",
  "poker_face",
  "blush_forgiven",
  "thinking",
  "excited_jetpack",
  "serious_safety",
] as const;

export type FlowyEmotion = (typeof FLOWY_EMOTIONS)[number];
export type FlowyFacing = "left" | "right";
export type FlowyArmPose =
  | "relaxed"
  | "wave"
  | "flail"
  | "crossed"
  | "chin_think"
  | "shield_eyes"
  | "tap_button"
  | "hold_prop"
  | "celebrate"
  | "angry_fists";
export type FlowyLegPose = "stand" | "walk" | "dangle" | "sit" | "stomp" | "hover";

/** Declarative inputs for the SVG rig; high-frequency values can be supplied by a ref-driven RAF engine. */
export interface FlowyPose {
  facing?: FlowyFacing;
  bodyTilt?: number;
  squashX?: number;
  squashY?: number;
  walkCycle?: number;
  headTilt?: number;
  eyeLookX?: number;
  eyeLookY?: number;
  antennaAngle?: number;
  altitude?: number;
  leftArmAngle?: number;
  rightArmAngle?: number;
  leftLegAngle?: number;
  rightLegAngle?: number;
  armPose?: FlowyArmPose;
  legPose?: FlowyLegPose;
}

export interface NormalizedFlowyPose {
  facing: FlowyFacing;
  bodyTilt: number;
  squashX: number;
  squashY: number;
  walkCycle: number;
  headTilt: number;
  eyeLookX: number;
  eyeLookY: number;
  antennaAngle: number;
  altitude: number;
  leftArmAngle?: number;
  rightArmAngle?: number;
  leftLegAngle?: number;
  rightLegAngle?: number;
  armPose?: FlowyArmPose;
  legPose?: FlowyLegPose;
}

function clampFinite(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function optionalAngle(value: number | undefined): number | undefined {
  return value === undefined ? undefined : clampFinite(value, -170, 170, 0);
}

export function normalizeFlowyPose(pose: FlowyPose = {}): NormalizedFlowyPose {
  return {
    facing: pose.facing === "left" ? "left" : "right",
    bodyTilt: clampFinite(pose.bodyTilt, -45, 45, 0),
    squashX: clampFinite(pose.squashX, 0.72, 1.28, 1),
    squashY: clampFinite(pose.squashY, 0.72, 1.28, 1),
    walkCycle: clampFinite(pose.walkCycle, -1_000, 1_000, 0),
    headTilt: clampFinite(pose.headTilt, -30, 30, 0),
    eyeLookX: clampFinite(pose.eyeLookX, -1, 1, 0),
    eyeLookY: clampFinite(pose.eyeLookY, -1, 1, 0),
    antennaAngle: clampFinite(pose.antennaAngle, -40, 40, 0),
    altitude: clampFinite(pose.altitude, 0, 140, 0),
    leftArmAngle: optionalAngle(pose.leftArmAngle),
    rightArmAngle: optionalAngle(pose.rightArmAngle),
    leftLegAngle: optionalAngle(pose.leftLegAngle),
    rightLegAngle: optionalAngle(pose.rightLegAngle),
    armPose: pose.armPose,
    legPose: pose.legPose,
  };
}
