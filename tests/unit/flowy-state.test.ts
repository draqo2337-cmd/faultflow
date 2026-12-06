import { describe, expect, it } from "vitest";
import { defaultPropForMood, isEmergencyPath } from "@/lib/mascot/flowy-state";

describe("Flowy state helpers", () => {
  it("maps tool-oriented moods to their matching SVG props", () => {
    expect(defaultPropForMood("detective")).toBe("magnifier");
    expect(defaultPropForMood("celebrate")).toBe("wrench");
    expect(defaultPropForMood("flashlight")).toBe("flashlight");
    expect(defaultPropForMood("serious_safety")).toBe("goggles");
    expect(defaultPropForMood("cool_sunglasses")).toBe("sunglasses");
    expect(defaultPropForMood("thinking")).toBe("gears_bulb");
    expect(defaultPropForMood("excited_jetpack")).toBe("jetpack");
    expect(defaultPropForMood("idle")).toBe("none");
    expect(defaultPropForMood("serious")).toBe("none");
  });

  it("recognizes only the emergency page and its nested route paths", () => {
    expect(isEmergencyPath("/emergency")).toBe(true);
    expect(isEmergencyPath("/emergency/")).toBe(true);
    expect(isEmergencyPath("/emergency/water-leak")).toBe(true);
    expect(isEmergencyPath("/")).toBe(false);
    expect(isEmergencyPath("/tools/emergency")).toBe(false);
    expect(isEmergencyPath("/emergency-mode")).toBe(false);
    expect(isEmergencyPath(null)).toBe(false);
  });
});
