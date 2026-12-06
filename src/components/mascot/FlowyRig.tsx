"use client";

import { useId } from "react";
import type { FlowyMood, FlowyProp, FlowySize } from "@/lib/mascot/flowy-state";
import { normalizeFlowyPose, type FlowyArmPose, type FlowyEmotion, type FlowyLegPose, type FlowyPose } from "@/lib/mascot/rig-types";

export interface FlowyRigProps {
  mood?: FlowyMood;
  emotion?: FlowyEmotion;
  prop?: FlowyProp;
  pose?: FlowyPose;
  size?: FlowySize;
  className?: string;
  label?: string;
  decorative?: boolean;
}

const DIMENSIONS: Record<FlowySize, number> = { sm: 64, md: 96, lg: 144 };

const MOOD_ARMS: Partial<Record<FlowyMood, FlowyArmPose>> = {
  squint_blinded: "shield_eyes",
  panic_drag: "flail",
  grumpy_angry: "angry_fists",
  poker_face: "crossed",
  blush_forgiven: "wave",
  thinking: "chin_think",
  excited_jetpack: "celebrate",
  celebrate: "celebrate",
};

const MOOD_LEGS: Partial<Record<FlowyMood, FlowyLegPose>> = {
  panic_drag: "dangle",
  dizzy_splat: "sit",
  sleepy: "sit",
  excited_jetpack: "hover",
};

function armAngles(pose: FlowyPose["armPose"], cycle: number): [number, number] {
  const sway = Math.sin(cycle) * 8;
  switch (pose) {
    case "wave": return [-132 + sway, 6];
    case "flail": return [-118 + Math.sin(cycle * 1.8) * 24, 118 - Math.sin(cycle * 1.8) * 24];
    case "crossed": return [52, -52];
    case "chin_think": return [6, -72];
    case "shield_eyes": return [-42, 42];
    case "tap_button": return [-95, -128];
    case "hold_prop": return [18, -24];
    case "celebrate": return [-138 + sway, 138 - sway];
    case "angry_fists": return [-42, 42];
    default: return [-5 + sway, 5 - sway];
  }
}

function legAngles(pose: FlowyLegPose, cycle: number): [number, number] {
  const stride = Math.sin(cycle) * 24;
  switch (pose) {
    case "walk": return [stride, -stride];
    case "dangle": return [-22 + stride * 0.2, 22 - stride * 0.2];
    case "sit": return [52, -52];
    case "stomp": return [Math.sin(cycle) * 13 + 10, -Math.sin(cycle) * 8 - 4];
    case "hover": return [23 + stride * 0.25, -23 - stride * 0.25];
    default: return [-3, 3];
  }
}

function CharacterFace({ mood, eyeLookX, eyeLookY, ids }: { mood: FlowyMood; eyeLookX: number; eyeLookY: number; ids: Record<string, string> }) {
  const pupilX = eyeLookX * 2.6;
  const pupilY = eyeLookY * 2.2;
  const closed = mood === "blink" || mood === "sleepy";
  const squinted = mood === "squint_blinded" || mood === "grumpy_angry";
  const poker = mood === "poker_face";
  const startled = mood === "surprised" || mood === "panic_drag";
  const spiral = mood === "dizzy" || mood === "dizzy_splat";

  return (
    <g className={`flowy-face flowy-face-${mood}`} data-flowy-part="face" aria-hidden="true">
      <g className="flowy-eyebrows" data-flowy-part="eyebrows" fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round">
        {mood === "grumpy_angry" && <><path d="m57 64 16 5m31-5-16 5" /><path d="m55 60 5 2m45-2-5 2" stroke="#fb7185" strokeWidth="2" /></>}
        {mood === "serious" && <><path d="m58 66 14 2m20-2-14 2" stroke="#67e8f9" /></>}
        {mood === "curious" && <><path d="m57 63 15-2m20 2-13 2" stroke="#94a3b8" /></>}
        {mood === "thinking" && <><path d="m58 64 14 1m20-2-13 1" stroke="#67e8f9" /></>}
        {mood === "poker_face" && <><path d="M58 65h14m20 0h14" stroke="#67e8f9" strokeWidth="2.2" /></>}
      </g>

      <g className="flowy-pupils" data-flowy-part="pupils">
        {closed ? (
          <g className="flowy-eyelids" data-flowy-part="eyelids" fill="none" stroke="#67e8f9" strokeWidth={mood === "sleepy" ? 4.2 : 3.4} strokeLinecap="round">
            {mood === "sleepy" ? <><path d="M57 77q8 8 16 1m12-1q8 7 16 0" /><path d="M59 75q5 2 10 0m21 0q5 2 10 0" stroke="#0f172a" strokeWidth="1.8" /></> : <><path d="M58 77q7 5 14 0m14 0q7 5 14 0" /><path d="M60 73q5 2 10 0m18 0q5 2 10 0" stroke="#0f172a" strokeWidth="1.8" /></>}
          </g>
        ) : squinted ? (
          <g className="flowy-eyelids" data-flowy-part="eyelids" fill="none" stroke="#67e8f9" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
            {mood === "squint_blinded" ? <><path d="m58 72 12 7-11 7m43-14-12 7 11 7" /><path d="m62 74 6 4m30-4-6 4" stroke="#cffafe" strokeWidth="1.6" /></> : <><path d="M58 79q7-6 14 0m14 0q7-6 14 0" /><path d="M59 74l12 4m29-4-12 4" stroke="#0f172a" strokeWidth="2.2" /></>}
          </g>
        ) : poker ? (
          <g className="flowy-eyelids" data-flowy-part="eyelids" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round">
            <path d="M58 78h14m20 0h14" />
            <path d="M60 76h8m22 0h8" stroke="#0f172a" strokeWidth="1.5" />
          </g>
        ) : spiral ? (
          <g className="flowy-eye-spirals" data-flowy-part="eyelids" fill="none" stroke="#67e8f9" strokeWidth="2.6" strokeLinecap="round">
            <path d="M71 77c-1-8-13-7-13 1 0 8 14 8 14-1 0-5-5-6-8-3m31 3c-1-8-13-7-13 1 0 8 14 8 14-1 0-5-5-6-8-3" />
          </g>
        ) : (
          <g className="flowy-eye-pair" data-flowy-part="eyelids">
            <ellipse cx="65" cy={mood === "curious" ? "75" : "77"} rx={mood === "curious" ? "7.2" : startled ? "7.4" : "6.2"} ry={startled ? "9.2" : "8"} fill="#22d3ee" opacity=".26" filter={`url(#${ids.eyeGlow})`} />
            <ellipse cx="95" cy="77" rx={mood === "curious" ? "5.7" : startled ? "7.4" : "6.2"} ry={startled ? "9.2" : "8"} fill="#22d3ee" opacity=".26" filter={`url(#${ids.eyeGlow})`} />
            <ellipse cx="65" cy={mood === "curious" ? "75" : "77"} rx={mood === "curious" ? "5.5" : "4.8"} ry={startled ? "7.5" : "6.2"} fill="url(#${ids.eye})" />
            <ellipse cx="95" cy="77" rx={mood === "curious" ? "4.7" : "4.8"} ry={startled ? "7.5" : "6.2"} fill="url(#${ids.eye})" />
            <g transform={`translate(${pupilX} ${pupilY})`} fill="#0e7490" opacity=".92">
              <ellipse cx="65" cy="77" rx="1.8" ry="3.2" />
              <ellipse cx="95" cy="77" rx="1.8" ry="3.2" />
            </g>
            <g fill="#ecfeff" opacity=".94"><circle cx={62 + pupilX * 0.35} cy={74 + pupilY * 0.35} r="1.6" /><circle cx={92 + pupilX * 0.35} cy={74 + pupilY * 0.35} r="1.6" /></g>
          </g>
        )}
      </g>

      <g className="flowy-cheeks" data-flowy-part="cheeks">
        {mood === "blush_forgiven" && <><ellipse cx="52" cy="86" rx="5.5" ry="3" fill="#fb7185" opacity=".72" /><ellipse cx="108" cy="86" rx="5.5" ry="3" fill="#fb7185" opacity=".72" /><path d="m55 85 2-2m-1 5 2-2m46-1 2-2m-1 5 2-2" stroke="#fecdd3" strokeWidth="1.2" strokeLinecap="round" /></>}
        {mood === "grumpy_angry" && <><ellipse cx="53" cy="86" rx="4.5" ry="2.7" fill="#fb7185" opacity=".5" /><ellipse cx="107" cy="86" rx="4.5" ry="2.7" fill="#fb7185" opacity=".5" /></>}
      </g>

      <g className="flowy-mouth" data-flowy-part="mouth" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {startled ? <ellipse cx="80" cy="94" rx="4.2" ry="5.4" fill="#083344" stroke="#67e8f9" strokeWidth="2.2" /> : null}
        {mood === "happy" || mood === "celebrate" || mood === "blush_forgiven" ? <path d="M72 92q8 9 16 0" strokeWidth="3.2" /> : null}
        {mood === "surprised" ? <ellipse cx="80" cy="94" rx="4" ry="5" /> : null}
        {poker || mood === "serious" || mood === "serious_safety" ? <path d="M74 94h12" strokeWidth="2.7" /> : null}
        {mood === "grumpy_angry" ? <path d="M74 95q6-5 12 0" strokeWidth="3.2" /> : null}
        {mood === "thinking" ? <path d="M76 95q4-2 8 0" strokeWidth="2.6" /> : null}
        {mood === "curious" ? <ellipse cx="80" cy="94" rx="2.8" ry="3.6" strokeWidth="2" /> : null}
        {mood === "sleepy" ? <path d="M76 95q4 2 8 0" strokeWidth="2.5" /> : null}
        {mood === "dizzy" || mood === "dizzy_splat" ? <path d="M74 95q6-3 12 0" strokeWidth="2.6" /> : null}
        {mood === "panic_drag" ? <path d="M73 94q3-5 6 0t6 0" strokeWidth="2.7" /> : null}
        {mood === "idle" || mood === "flashlight" || mood === "detective" || mood === "blink" || mood === "cool_sunglasses" ? <path d="M75 94q5 4 10 0" strokeWidth="2.7" /> : null}
      </g>

      {mood === "panic_drag" && <path className="flowy-sweat-drop" data-flowy-part="sweat" d="M113 62c-1 4-5 7-5 11a5 5 0 0 0 10 0c0-4-4-7-5-11Z" fill="#67e8f9" stroke="#cffafe" strokeWidth="1.5" />}
      {mood === "grumpy_angry" && <g className="flowy-anger-steam" data-flowy-part="steam" fill="none" stroke="#fb7185" strokeWidth="2.4" strokeLinecap="round"><path d="M112 48q5-5 1-9m5 8q6-4 3-9" /></g>}
      {mood === "blush_forgiven" && <g className="flowy-hearts" data-flowy-part="hearts" fill="#fb7185" stroke="#fff1f2" strokeWidth=".8"><path d="M46 54c-4-4-9 2-2 7l3 2 3-3c5-6-1-10-4-6Z" /><path d="M113 52c-3-3-7 2-2 5l2 2 3-2c4-4-1-8-3-5Z" /></g>}
      {mood === "dizzy_splat" && <g className="flowy-orbit-stars" data-flowy-part="stars" fill="#fbbf24"><path d="m49 47 1.6 4 4.2.3-3.3 2.6 1.1 4-3.6-2.3-3.6 2.3 1.1-4-3.3-2.6 4.2-.3Z" /><path d="m111 43 1.2 3 3.2.2-2.5 2  .8 3-2.7-1.7-2.7 1.7.8-3-2.5-2 3.2-.2Z" /></g>}
    </g>
  );
}

function CharacterProp({ prop, ids }: { prop: FlowyProp; ids: Record<string, string> }) {
  if (prop === "none") return null;
  return (
    <g className={`flowy-prop flowy-prop-${prop}`} data-flowy-prop={prop} aria-hidden="true">
      {prop === "wrench" && <g transform="translate(119 113) rotate(-38)"><path d="M0 5 19 24" stroke="#334155" strokeWidth="10" strokeLinecap="round" /><path d="M0 5 19 24" stroke={`url(#${ids.metal})`} strokeWidth="6" strokeLinecap="round" /><path d="M-8-3a10 10 0 0 0 13 13l-4 4 7 7 4-4A10 10 0 0 0 25 4l-7 6-6-6 6-6A10 10 0 0 0 5-1L1 3Z" fill={`url(#${ids.metal})`} stroke="#334155" strokeWidth="2.1" strokeLinejoin="round" /><path d="m-2 0 3 3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></g>}
      {prop === "goggles" && <g className="flowy-goggles" transform="translate(0 0)"><path d="M48 75h8m49 0h8" stroke="#ca8a04" strokeWidth="4" strokeLinecap="round" /><rect x="55" y="68" width="24" height="17" rx="7" fill={`url(#${ids.goggles})`} fillOpacity=".9" stroke="#eab308" strokeWidth="3" /><rect x="81" y="68" width="24" height="17" rx="7" fill={`url(#${ids.goggles})`} fillOpacity=".9" stroke="#eab308" strokeWidth="3" /><path d="M79 75h2" stroke="#fef08a" strokeWidth="3" /><path d="M59 71q5-3 10-1m16 1q5-3 10-1" stroke="#fff7cc" strokeWidth="1.5" strokeLinecap="round" /></g>}
      {prop === "flashlight" && <g className="flowy-flashlight" transform="translate(123 99) rotate(-25)"><path d="m-4 1 25-14 9 26-28 9Z" fill="#fbbf24" fillOpacity=".14" /><rect x="-8" y="2" width="25" height="13" rx="4" fill={`url(#${ids.metal})`} stroke="#854d0e" strokeWidth="2.4" /><path d="M13 4h7v9h-7" fill="#fef3c7" stroke="#854d0e" strokeWidth="2" /><path d="M-3 5v7" stroke="#fff7cc" strokeWidth="2" strokeLinecap="round" /></g>}
      {prop === "magnifier" && <g className="flowy-magnifier" transform="translate(122 101) rotate(-18)"><path d="m-1 25 12 18" stroke="#78350f" strokeWidth="9" strokeLinecap="round" /><path d="m-1 25 12 18" stroke={`url(#${ids.metal})`} strokeWidth="5" strokeLinecap="round" /><circle cx="-3" cy="8" r="16" fill="#bae6fd" fillOpacity=".35" stroke={`url(#${ids.metal})`} strokeWidth="5" /><path d="M-12 2a11 11 0 0 1 10-6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /></g>}
      {prop === "sunglasses" && <g className="flowy-sunglasses" data-flowy-part="sunglasses"><path d="M49 75h6m51 0h6" stroke="#0f172a" strokeWidth="3" /><rect x="54" y="69" width="26" height="18" rx="6" fill={`url(#${ids.sunglasses})`} stroke="#020617" strokeWidth="2.4" /><rect x="80" y="69" width="26" height="18" rx="6" fill={`url(#${ids.sunglasses})`} stroke="#020617" strokeWidth="2.4" /><path d="M80 75q3-3 6 0" fill="none" stroke="#0f172a" strokeWidth="3" /><path d="M58 72q7-3 13-1m14 1q7-3 13-1" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".8" /></g>}
      {prop === "oil_mug" && <g className="flowy-oil-mug" transform="translate(119 119)"><path d="M2 4v5m7-8v8" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" opacity=".85" /><path d="M0 8h18v17q0 4-4 4H4q-4 0-4-4Z" fill={`url(#${ids.mug})`} stroke="#334155" strokeWidth="2" /><path d="M18 12h4a4 4 0 0 1 0 8h-4" fill="none" stroke="#334155" strokeWidth="3" /><path d="M6 16h7m-4-3v7" stroke="#fef3c7" strokeWidth="2" strokeLinecap="round" /></g>}
      {prop === "musical_notes" && <g className="flowy-musical-notes" fill="#22d3ee" stroke="#cffafe" strokeWidth=".8"><path d="M113 52V34l15-3v17h-3V36l-9 2v14Z" /><ellipse cx="112" cy="53" rx="4" ry="2.8" transform="rotate(-20 112 53)" /><ellipse cx="122" cy="49" rx="4" ry="2.8" transform="rotate(-20 122 49)" /><path d="m48 47 2 4 4 1-4 2-1 4-2-4-4-1 4-2Z" /></g>}
      {prop === "gears_bulb" && <g className="flowy-gears-bulb" data-flowy-part="gears-bulb"><g transform="translate(119 48)" fill={`url(#${ids.metal})`} stroke="#475569" strokeWidth="1.4"><path d="m0-9 3 1 3-3 2 2-2 4 1 3 4 1v3l-4 1-1 3 2 4-2 2-3-3-3 1-1 4h-3l-1-4-3-1-3 3-2-2 2-4-1-3-4-1v-3l4-1 1-3-2-4 2-2 3 3 3-1 1-4h3Z" transform="scale(.7)" /><circle r="3" fill="#f8fafc" /></g><g transform="translate(139 37)"><path d="M-6 0a6 6 0 1 1 12 0c0 3-2 4-3 6H-3C-4 4-6 3-6 0Z" fill={`url(#${ids.bulb})`} stroke="#ca8a04" strokeWidth="1.5" /><path d="M-3 8h6m-5 3h4" stroke="#ca8a04" strokeWidth="1.5" strokeLinecap="round" /><path d="M0-11v-3m-9 5-2-2m20 2 2-2" stroke="#facc15" strokeWidth="1.6" strokeLinecap="round" /></g></g>}
      {prop === "jetpack" && <g className="flowy-jetpack" transform="translate(120 102)"><rect x="0" y="-5" width="12" height="31" rx="5" fill={`url(#${ids.metal})`} stroke="#334155" strokeWidth="2" /><rect x="13" y="-5" width="12" height="31" rx="5" fill={`url(#${ids.metal})`} stroke="#334155" strokeWidth="2" /><path d="M4 27q-5 8 1 15l4-11m9-4q-5 9 2 15l3-11" fill="#fb923c" opacity=".88" stroke="#fef3c7" strokeWidth="1.4" /><path d="M6 27q-3 5 0 9m12-9q-3 5 0 9" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" /></g>}
      {prop === "mini_fridge" && <g className="flowy-mini-fridge" transform="translate(119 102)"><rect x="0" y="0" width="32" height="48" rx="7" fill={`url(#${ids.ceramic})`} stroke="#334155" strokeWidth="2.5" /><path d="M1 22h30" stroke="#64748b" strokeWidth="2" /><path d="M25 9v8m0 11v7" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" /><circle cx="10" cy="13" r="2.1" fill="#22d3ee" /><circle cx="18" cy="13" r="2.1" fill="#22d3ee" /><ellipse cx="14" cy="18" rx="2" ry="2.7" fill="none" stroke="#0f172a" strokeWidth="1.2" /><path d="M4 42h10" stroke="#cbd5e1" strokeWidth="2" /></g>}
      {prop === "ladder" && <g className="flowy-ladder" transform="translate(22 102)" fill="none" stroke="#ca8a04" strokeWidth="3.2" strokeLinecap="round"><path d="m0 47 8-45m20 45L20 2" /><path d="m4 35 21 0m-18-12 15 0m-13-11 11 0m-9-9 8 0" stroke="#facc15" /><path d="M-3 48h35" stroke="#854d0e" strokeWidth="2" /></g>}
    </g>
  );
}

function MoodAccents({ mood }: { mood: FlowyMood }) {
  if (mood === "thinking") return <g className="flowy-thinking-accents" data-flowy-part="thinking-accents" aria-hidden="true"><path d="M126 21a4 4 0 1 1 5 4q-2 1-2 3" fill="none" stroke="#facc15" strokeWidth="2" strokeLinecap="round" /><circle cx="129" cy="32" r="1.2" fill="#facc15" /><circle cx="139" cy="56" r="2" fill="#22d3ee" /><circle cx="145" cy="49" r="1.3" fill="#facc15" /></g>;
  if (mood === "celebrate" || mood === "excited_jetpack") return <g className="flowy-confetti" data-flowy-part="confetti" aria-hidden="true" fill="#22d3ee"><path d="m44 55 2 5 5 1-4 3-1 5-3-4-5-1 4-3Z" /><path d="m116 49 1.5 4 4 .5-3 2.5-.8 4-2.7-2.3-4-.2 2.4-3.2Z" /><circle cx="43" cy="72" r="1.8" fill="#facc15" /><circle cx="119" cy="65" r="1.8" fill="#fb7185" /></g>;
  return null;
}

export function FlowyRig({
  mood = "idle",
  emotion,
  prop = "none",
  pose: poseInput,
  size = "md",
  className = "",
  label = "Flowy, friendly appliance repair robot",
  decorative = false,
}: FlowyRigProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const ids = {
    ceramic: `flowy-ceramic-${reactId}`,
    limb: `flowy-limb-${reactId}`,
    torso: `flowy-torso-${reactId}`,
    visor: `flowy-visor-${reactId}`,
    eye: `flowy-eye-${reactId}`,
    eyeGlow: `flowy-eye-glow-${reactId}`,
    metal: `flowy-metal-${reactId}`,
    goggles: `flowy-goggles-${reactId}`,
    sunglasses: `flowy-sunglasses-${reactId}`,
    mug: `flowy-mug-${reactId}`,
    bulb: `flowy-bulb-${reactId}`,
    shadow: `flowy-shadow-${reactId}`,
  };
  const pose = normalizeFlowyPose(poseInput);
  const activeMood = emotion ?? mood;
  const armPose = pose.armPose ?? MOOD_ARMS[activeMood] ?? "relaxed";
  const legPose = pose.legPose ?? MOOD_LEGS[activeMood] ?? "stand";
  const [defaultLeftArm, defaultRightArm] = armAngles(armPose, pose.walkCycle);
  const [defaultLeftLeg, defaultRightLeg] = legAngles(legPose, pose.walkCycle);
  const leftArm = pose.leftArmAngle ?? defaultLeftArm;
  const rightArm = pose.rightArmAngle ?? defaultRightArm;
  const leftLeg = pose.leftLegAngle ?? defaultLeftLeg;
  const rightLeg = pose.rightLegAngle ?? defaultRightLeg;
  const shadowX = Math.max(0.34, 1 - pose.altitude / 180);
  const shadowY = Math.max(0.5, 1 - pose.altitude / 280);
  const shadowOpacity = Math.max(0.06, 0.36 - pose.altitude / 380);
  const tiltTransform = `translate(80 91) rotate(${pose.bodyTilt}) scale(${pose.squashX} ${pose.squashY}) translate(-80 -91)`;
  const facingTransform = pose.facing === "left" ? "translate(160 0) scale(-1 1)" : undefined;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 160 176"
      width={DIMENSIONS[size]}
      height={DIMENSIONS[size]}
      className={`flowy-character ${className}`.trim()}
      data-mood={activeMood}
      data-emotion={activeMood}
      data-prop={prop}
      data-thinking-bulb={activeMood === "thinking" ? "false" : undefined}
      data-facing={pose.facing}
      data-arm-pose={armPose}
      data-leg-pose={legPose}
      data-flowy-altitude={pose.altitude}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
    >
      <defs>
        <radialGradient id={ids.ceramic} cx="28%" cy="20%" r="86%"><stop offset="0" stopColor="#ffffff" /><stop offset=".46" stopColor="#f8fafc" /><stop offset=".78" stopColor="#e2e8f0" /><stop offset="1" stopColor="#cbd5e1" /></radialGradient>
        <linearGradient id={ids.limb} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#f1f5f9" /><stop offset="1" stopColor="#cbd5e1" /></linearGradient>
        <linearGradient id={ids.torso} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#475569" /><stop offset=".34" stopColor="#334155" /><stop offset=".72" stopColor="#1e293b" /><stop offset="1" stopColor="#0f172a" /></linearGradient>
        <linearGradient id={ids.visor} x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stopColor="#1e293b" /><stop offset=".45" stopColor="#0b1220" /><stop offset="1" stopColor="#020617" /></linearGradient>
        <radialGradient id={ids.eye} cx="30%" cy="22%" r="80%"><stop offset="0" stopColor="#ecfeff" /><stop offset=".35" stopColor="#67e8f9" /><stop offset="1" stopColor="#06b6d4" /></radialGradient>
        <linearGradient id={ids.metal} x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".28" stopColor="#cbd5e1" /><stop offset=".62" stopColor="#94a3b8" /><stop offset="1" stopColor="#475569" /></linearGradient>
        <linearGradient id={ids.goggles} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef9c3" stopOpacity=".9" /><stop offset=".5" stopColor="#facc15" stopOpacity=".7" /><stop offset="1" stopColor="#ca8a04" stopOpacity=".78" /></linearGradient>
        <linearGradient id={ids.sunglasses} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#334155" /><stop offset=".4" stopColor="#0f172a" /><stop offset="1" stopColor="#020617" /></linearGradient>
        <linearGradient id={ids.mug} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbbf24" /><stop offset=".35" stopColor="#f8fafc" /><stop offset="1" stopColor="#cbd5e1" /></linearGradient>
        <radialGradient id={ids.bulb} cx="30%" cy="25%" r="80%"><stop offset="0" stopColor="#fff7cc" /><stop offset="1" stopColor="#facc15" /></radialGradient>
        <radialGradient id={ids.shadow} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#0f172a" stopOpacity=".3" /><stop offset="1" stopColor="#0f172a" stopOpacity="0" /></radialGradient>
        <filter id={ids.eyeGlow} x="-55%" y="-55%" width="210%" height="210%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="2.1" result="softGlow" /><feMerge><feMergeNode in="softGlow" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>

      <ellipse className="flowy-floor-shadow" data-flowy-part="floor-shadow" cx="80" cy="169" rx="36" ry="5.5" fill={`url(#${ids.shadow})`} opacity={shadowOpacity} transform={`translate(80 169) scale(${shadowX} ${shadowY}) translate(-80 -169)`} aria-hidden="true" />

      <g className="flowy-altitude-rig" transform={`translate(0 ${-pose.altitude})`}>
        <g className="flowy-facing-rig" transform={facingTransform}>
          <g className="flowy-pose-rig">
            <g className="flowy-antenna-rig" data-flowy-part="antenna" transform={`rotate(${pose.antennaAngle} 80 36)`}>
              <g className="flowy-antenna"><path d="M80 40V23" fill="none" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" /><path d="M80 36V22" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" /><circle className="flowy-antenna-tip" cx="80" cy="17" r="7" fill={`url(#${ids.eye})`} stroke="#0f172a" strokeWidth="3" /><path d="M77 15q3-4 6 0" fill="none" stroke="#ecfeff" strokeWidth="2" strokeLinecap="round" /></g>
            </g>

            <g className="flowy-robot-body" data-flowy-part="body" transform={tiltTransform}>
              <g className="flowy-body-breath">
                <g className="flowy-limbs flowy-legs" data-flowy-part="legs">
                  <g className="flowy-limb flowy-left-leg" data-flowy-part="leftLeg" transform={`translate(67 136) rotate(${leftLeg})`}><path d="M0 0c-6 5-8 15-5 24l-4 7q0 5 6 5h13q5-2 3-7l-5-7 1-17Z" fill={`url(#${ids.limb})`} stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" /><path d="M-5 30q6-3 15 0" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" /><path d="M-3 8q3-3 7-3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></g>
                  <g className="flowy-limb flowy-right-leg" data-flowy-part="rightLeg" transform={`translate(93 136) rotate(${rightLeg})`}><path d="M0 0c6 5 8 15 5 24l4 7q0 5-6 5H-10q-5-2-3-7l5-7-1-17Z" fill={`url(#${ids.limb})`} stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" /><path d="M5 30q-6-3-15 0" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" /><path d="M3 8q-3-3-7-3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></g>
                </g>

                <g className="flowy-torso" data-flowy-part="torso">
                  <path d="M53 84q-8 2-9 11l-2 39q0 10 10 12h56q10-2 10-12l-2-39q-1-9-9-11Z" fill={`url(#${ids.ceramic})`} stroke="#0f172a" strokeWidth="4.2" strokeLinejoin="round" />
                  <path d="M60 103q20 8 40 0v31q-20 9-40 0Z" fill={`url(#${ids.torso})`} stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
                  <path d="M65 107q15 5 30 0" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" opacity=".72" />
                  <path d="M63 135q17 6 34 0" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="80" cy="128" r="5" fill={`url(#${ids.eye})`} stroke="#0f172a" strokeWidth="2" /><circle cx="78.5" cy="126.5" r="1.4" fill="#fff" />
                </g>

                <g className="flowy-head" data-flowy-part="head" transform={`rotate(${pose.headTilt} 80 67)`}>
                  <path d="M80 30c-23 0-39 14-39 37v13q0 17 17 22l22 5 22-5q17-5 17-22V67c0-23-16-37-39-37Z" fill={`url(#${ids.ceramic})`} stroke="#0f172a" strokeWidth="4.4" strokeLinejoin="round" />
                  <path d="M54 42q9-9 22-8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".9" />
                  <path className="flowy-visor" d="M48 58q2-8 10-10h44q8 2 10 10v30q-2 9-10 10H58q-8-1-10-10Z" fill={`url(#${ids.visor})`} stroke="#334155" strokeWidth="3" />
                  <path d="M55 59q11-7 24-5" fill="none" stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round" opacity=".58" />
                  <path d="M59 64q7-3 13-2" fill="none" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" opacity=".45" />
                  <CharacterFace mood={activeMood} eyeLookX={pose.eyeLookX} eyeLookY={pose.eyeLookY} ids={ids} />
                </g>

                <g className="flowy-limbs flowy-arms" data-flowy-part="arms">
                  <g className="flowy-limb flowy-left-arm" data-flowy-part="leftArm" transform={`translate(48 91) rotate(${leftArm})`}><path d="M0 1c-7 3-11 13-10 22l-3 14q1 6 7 6h6q6-2 5-8l-1-11 6-12Q9 5 0 1Z" fill={`url(#${ids.limb})`} stroke="#0f172a" strokeWidth="3.1" strokeLinejoin="round" /><path d="M-7 37q6-3 12 0" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" /><path d="M-4 7q3-3 6-2" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /></g>
                  <g className="flowy-limb flowy-right-arm" data-flowy-part="rightArm" transform={`translate(112 91) scale(-1 1) rotate(${-rightArm})`}><path d="M0 1c-7 3-11 13-10 22l-3 14q1 6 7 6h6q6-2 5-8l-1-11 6-12Q9 5 0 1Z" fill={`url(#${ids.limb})`} stroke="#0f172a" strokeWidth="3.1" strokeLinejoin="round" /><path d="M-7 37q6-3 12 0" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" /><path d="M-4 7q3-3 6-2" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /></g>
                </g>
              </g>
            </g>

            <MoodAccents mood={activeMood} />
            <CharacterProp prop={prop} ids={ids} />
          </g>
        </g>
      </g>
    </svg>
  );
}
