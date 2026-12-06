import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { FlowyCharacter } from "@/components/mascot/FlowyCharacter";
import { FLOWY_MOODS, FLOWY_PROPS } from "@/lib/mascot/flowy-state";
import { normalizeFlowyPose } from "@/lib/mascot/rig-types";

afterEach(cleanup);

describe("FlowyCharacter / FlowyRig", () => {
  it("renders every supported emotion as accessible scalable inline SVG art", () => {
    expect(FLOWY_MOODS.length).toBeGreaterThanOrEqual(16);
    for (const mood of FLOWY_MOODS) {
      const { unmount } = render(<FlowyCharacter mood={mood} size="lg" />);
      const character = screen.getByRole("img", { name: "Flowy, friendly appliance repair robot" });
      expect(character.tagName.toLowerCase()).toBe("svg");
      expect(character).toHaveAttribute("viewBox", "0 0 160 176");
      expect(character).toHaveAttribute("data-mood", mood);
      expect(character).toHaveAttribute("data-emotion", mood);
      expect(character).toHaveAttribute("width", "144");
      expect(character).toHaveAttribute("height", "144");
      expect(character.querySelector(".flowy-antenna-tip")).toBeInTheDocument();
      expect(character.querySelector(".flowy-robot-body")).toBeInTheDocument();
      expect(character.querySelector(".flowy-face")).toBeInTheDocument();
      expect(character.querySelector('[data-flowy-part="head"]')).toBeInTheDocument();
      expect(character.querySelector('[data-flowy-part="leftArm"]')).toBeInTheDocument();
      expect(character.querySelector('[data-flowy-part="rightArm"]')).toBeInTheDocument();
      expect(character.querySelector('[data-flowy-part="leftLeg"]')).toBeInTheDocument();
      expect(character.querySelector('[data-flowy-part="rightLeg"]')).toBeInTheDocument();
      unmount();
    }
  });

  it("renders the declarative prop artwork without external assets", () => {
    expect(FLOWY_PROPS).toEqual([
      "none", "wrench", "goggles", "flashlight", "magnifier", "sunglasses", "oil_mug",
      "musical_notes", "gears_bulb", "jetpack", "mini_fridge", "ladder",
    ]);
    for (const prop of FLOWY_PROPS) {
      const { container, unmount } = render(<FlowyCharacter prop={prop} />);
      const character = container.querySelector("svg");
      expect(character).toHaveAttribute("data-prop", prop);
      if (prop === "none") expect(character?.querySelector("[data-flowy-prop]")).toBeNull();
      else expect(character?.querySelector(`[data-flowy-prop="${prop}"]`)).toBeInTheDocument();
      unmount();
    }
  });

  it("builds glossy 2.5D shading, visor glare, cyan bloom, and a ground shadow", () => {
    const { container } = render(<FlowyCharacter mood="happy" />);
    const character = container.querySelector("svg");
    expect(character?.querySelector("linearGradient")).toBeInTheDocument();
    expect(character?.querySelector("radialGradient")).toBeInTheDocument();
    expect(character?.querySelector("filter feGaussianBlur")).toHaveAttribute("stdDeviation", "2.1");
    expect(character?.querySelector(".flowy-head path")).toBeInTheDocument();
    expect(character?.querySelector(".flowy-visor")).toBeInTheDocument();
    expect(character?.querySelector('[data-flowy-part="floor-shadow"]')).toHaveAttribute("cy", "169");
    expect(character?.querySelector('[data-flowy-part="face"]')).toBeInTheDocument();
  });

  it("shrinks and fades the floor shadow as altitude increases", () => {
    const { container, rerender } = render(<FlowyCharacter pose={{ altitude: 0 }} />);
    const shadow = container.querySelector('[data-flowy-part="floor-shadow"]');
    const groundedOpacity = Number(shadow?.getAttribute("opacity"));
    const groundedTransform = shadow?.getAttribute("transform");
    rerender(<FlowyCharacter pose={{ altitude: 90 }} />);
    expect(Number(shadow?.getAttribute("opacity"))).toBeLessThan(groundedOpacity);
    expect(shadow?.getAttribute("transform")).not.toBe(groundedTransform);
    expect(container.querySelector(".flowy-altitude-rig")).toHaveAttribute("transform", "translate(0 -90)");
  });

  it("applies independent facing, arm/leg poses, tracking, tilt, and squash inputs", () => {
    const { container } = render(<FlowyCharacter pose={{
      facing: "left", bodyTilt: 12, squashX: 1.1, squashY: 0.9, walkCycle: 1.2,
      headTilt: -8, eyeLookX: 0.5, eyeLookY: -0.25, antennaAngle: 6,
      leftArmAngle: 15, rightArmAngle: -24, leftLegAngle: 30, rightLegAngle: -18,
      armPose: "flail", legPose: "walk", altitude: 24,
    }} />);
    const character = container.querySelector("svg");
    expect(character).toHaveAttribute("data-facing", "left");
    expect(character).toHaveAttribute("data-arm-pose", "flail");
    expect(character).toHaveAttribute("data-leg-pose", "walk");
    expect(container.querySelector(".flowy-facing-rig")).toHaveAttribute("transform", "translate(160 0) scale(-1 1)");
    expect(container.querySelector('[data-flowy-part="leftArm"]')).toHaveAttribute("transform", "translate(48 91) rotate(15)");
    expect(container.querySelector('[data-flowy-part="rightArm"]')).toHaveAttribute("transform", "translate(112 91) scale(-1 1) rotate(24)");
    expect(container.querySelector('[data-flowy-part="leftLeg"]')).toHaveAttribute("transform", "translate(67 136) rotate(30)");
    expect(container.querySelector('[data-flowy-part="head"]')).toHaveAttribute("transform", "rotate(-8 80 67)");
  });

  it("uses pose-aware default limbs for the emotion engine while allowing explicit overrides", () => {
    const { container, rerender } = render(<FlowyCharacter mood="poker_face" />);
    expect(container.querySelector("svg")).toHaveAttribute("data-arm-pose", "crossed");
    expect(container.querySelector("svg")).toHaveAttribute("data-leg-pose", "stand");
    rerender(<FlowyCharacter mood="thinking" />);
    expect(container.querySelector("svg")).toHaveAttribute("data-arm-pose", "chin_think");
    expect(container.querySelector(".flowy-thinking-accents")).toBeInTheDocument();
    rerender(<FlowyCharacter mood="serious_safety" prop="goggles" />);
    expect(container.querySelector(".flowy-goggles")).toBeInTheDocument();
  });

  it("renders the defining visual cues for Flowy's signature emotions", () => {
    const { container, rerender } = render(<FlowyCharacter mood="squint_blinded" />);
    expect(container.querySelector("svg")).toHaveAttribute("data-arm-pose", "shield_eyes");
    rerender(<FlowyCharacter mood="panic_drag" />);
    expect(container.querySelector(".flowy-sweat-drop")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("data-leg-pose", "dangle");
    rerender(<FlowyCharacter mood="dizzy_splat" />);
    expect(container.querySelector(".flowy-orbit-stars")).toBeInTheDocument();
    rerender(<FlowyCharacter mood="grumpy_angry" />);
    expect(container.querySelector(".flowy-anger-steam")).toBeInTheDocument();
    rerender(<FlowyCharacter mood="blush_forgiven" />);
    expect(container.querySelector(".flowy-hearts")).toBeInTheDocument();
    rerender(<FlowyCharacter mood="cool_sunglasses" prop="sunglasses" />);
    expect(container.querySelector(".flowy-sunglasses")).toBeInTheDocument();
  });

  it("keeps per-instance gradient and filter ids unique for reusable and SSR-rendered art", () => {
    const markup = renderToString(<><FlowyCharacter mood="happy" /><FlowyCharacter mood="thinking" /></>);
    const container = document.createElement("div");
    container.innerHTML = markup;
    const ids = [...container.querySelectorAll("[id]")].map((node) => node.id);
    expect(ids.length).toBeGreaterThan(10);
    expect(new Set(ids).size).toBe(ids.length);
    const eyeFilterIds = [...container.querySelectorAll("filter")].map((filter) => filter.id);
    const referencedFilterIds = [...markup.matchAll(/url\(#(flowy-eye-glow-[^)]+)\)/g)].map((match) => match[1]);
    expect(new Set(eyeFilterIds).size).toBe(eyeFilterIds.length);
    expect(new Set(referencedFilterIds)).toEqual(new Set(eyeFilterIds));
    expect(container.querySelector("svg.flowy-character")).toHaveAttribute("data-emotion", "happy");
  });

  it("supports caller labels and decorative embedding without duplicate announcements", () => {
    const { rerender } = render(<FlowyCharacter label="Repair helper" mood="detective" prop="magnifier" />);
    expect(screen.getByRole("img", { name: "Repair helper" })).toHaveAttribute("data-mood", "detective");
    rerender(<FlowyCharacter decorative mood="happy" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(document.querySelector("svg.flowy-character")).toHaveAttribute("aria-hidden", "true");
  });

  it("falls back to calm idle art and medium dimensions", () => {
    render(<FlowyCharacter />);
    const character = screen.getByRole("img", { name: "Flowy, friendly appliance repair robot" });
    expect(character).toHaveAttribute("data-mood", "idle");
    expect(character).toHaveAttribute("data-prop", "none");
    expect(character).toHaveAttribute("width", "96");
    expect(character).toHaveAttribute("height", "96");
  });

  it("normalizes invalid and out-of-range numeric physics inputs deterministically", () => {
    expect(normalizeFlowyPose({
      facing: "left", bodyTilt: Number.POSITIVE_INFINITY, squashX: -10, squashY: 5,
      walkCycle: Number.NaN, headTilt: -50, eyeLookX: 8, eyeLookY: -9,
      antennaAngle: 90, altitude: 400, leftArmAngle: Number.NaN,
    })).toMatchObject({
      facing: "left", bodyTilt: 0, squashX: 0.72, squashY: 1.28, walkCycle: 0,
      headTilt: -30, eyeLookX: 1, eyeLookY: -1, antennaAngle: 40,
      altitude: 140, leftArmAngle: 0,
    });
    expect(normalizeFlowyPose({ facing: "right", altitude: -4 }).altitude).toBe(0);
  });
});
