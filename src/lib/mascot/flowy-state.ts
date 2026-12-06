import type { MessageKey } from "@/lib/i18n/messages/en";

export const FLOWY_MOODS = [
  "idle",
  "happy",
  "surprised",
  "serious",
  "sleepy",
  "detective",
  "dizzy",
  "celebrate",
  "flashlight",
] as const;

export type FlowyMood = (typeof FLOWY_MOODS)[number];

export const FLOWY_PROPS = ["none", "wrench", "goggles", "flashlight", "magnifier"] as const;
export type FlowyProp = (typeof FLOWY_PROPS)[number];
export type FlowySize = "sm" | "md" | "lg";
export type QuoteVerdict = "fair" | "high" | "red_flag";
export type FlowyMessageKey = Extract<MessageKey, `flowy.${string}`>;

export const FLOWY_SNOOZE_STORAGE_KEY = "faultflow_flowy_snoozed";

export interface FlowyVisualState {
  mood: FlowyMood;
  prop: FlowyProp;
  messageKey: FlowyMessageKey | null;
  safetyMode: boolean;
}

export const INITIAL_FLOWY_VISUAL_STATE: FlowyVisualState = {
  mood: "idle",
  prop: "none",
  messageKey: null,
  safetyMode: false,
};

export function isEmergencyPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname === "/emergency" || pathname.startsWith("/emergency/");
}

export function defaultPropForMood(mood: FlowyMood): FlowyProp {
  switch (mood) {
    case "detective":
      return "magnifier";
    case "celebrate":
      return "wrench";
    case "flashlight":
      return "flashlight";
    default:
      return "none";
  }
}
