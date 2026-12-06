import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FlowyCharacter } from "@/components/mascot/FlowyCharacter";
import { FLOWY_MOODS, FLOWY_PROPS, type FlowyMood, type FlowyProp } from "@/lib/mascot/flowy-state";

afterEach(cleanup);

describe("FlowyCharacter", () => {
  it("renders every supported mood as accessible scalable inline SVG art", () => {
    for (const mood of FLOWY_MOODS) {
      const { unmount } = render(<FlowyCharacter mood={mood} size="lg" />);
      const character = screen.getByRole("img", { name: "Flowy, friendly appliance repair robot" });
      expect(character.tagName.toLowerCase()).toBe("svg");
      expect(character).toHaveAttribute("viewBox", "0 0 160 176");
      expect(character).toHaveAttribute("data-mood", mood);
      expect(character).toHaveAttribute("width", "144");
      expect(character).toHaveAttribute("height", "144");
      expect(character.querySelector(".flowy-antenna-tip")).toBeInTheDocument();
      expect(character.querySelector(".flowy-robot-body")).toBeInTheDocument();
      expect(character.querySelector(".flowy-face")).toBeInTheDocument();
      unmount();
    }
  });

  it("renders the declarative prop artwork without external assets", () => {
    for (const prop of FLOWY_PROPS) {
      const { container, unmount } = render(<FlowyCharacter prop={prop} />);
      const character = container.querySelector("svg");
      expect(character).toHaveAttribute("data-prop", prop);
      if (prop === "none") expect(character?.querySelector("[data-flowy-prop]")).toBeNull();
      else expect(character?.querySelector(`[data-flowy-prop="${prop}"]`)).toBeInTheDocument();
      unmount();
    }
  });

  it("supports caller labels and decorative embedding without duplicate announcements", () => {
    const { rerender } = render(<FlowyCharacter label="Repair helper" mood="detective" prop="magnifier" />);
    expect(screen.getByRole("img", { name: "Repair helper" })).toHaveAttribute("data-mood", "detective");
    rerender(<FlowyCharacter decorative mood="happy" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(document.querySelector("svg.flowy-character")).toHaveAttribute("aria-hidden", "true");
  });

  it("falls back to the calm idle robot and medium dimensions", () => {
    render(<FlowyCharacter />);
    const character = screen.getByRole("img", { name: "Flowy, friendly appliance repair robot" });
    expect(character).toHaveAttribute("data-mood", "idle");
    expect(character).toHaveAttribute("data-prop", "none");
    expect(character).toHaveAttribute("width", "96");
    expect(character).toHaveAttribute("height", "96");
  });

  it("keeps the component contract aligned to all specified moods and props", () => {
    const moodSet: readonly FlowyMood[] = ["idle", "happy", "surprised", "serious", "sleepy", "detective", "dizzy", "celebrate", "flashlight"];
    const propSet: readonly FlowyProp[] = ["none", "wrench", "goggles", "flashlight", "magnifier"];
    expect(FLOWY_MOODS).toEqual(moodSet);
    expect(FLOWY_PROPS).toEqual(propSet);
  });
});
