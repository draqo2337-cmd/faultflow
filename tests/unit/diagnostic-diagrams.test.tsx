import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { DiagnosticDiagram } from "@/components/diagnostic/diagrams/DiagnosticDiagram";
import { diagnosticTrees } from "@/data/trees";
import type { DiagnosticDiagramId } from "@/types/diagnostic";

const DIAGRAM_IDS: readonly DiagnosticDiagramId[] = [
  "washer-drain-filter",
  "water-inlet-screen",
  "dishwasher-sump-filter",
  "dryer-airflow-vent",
  "fridge-coils-airflow",
  "oven-breaker-sensor",
  "ac-filter-clearance",
  "rating-plate-locations",
];

afterEach(() => {
  delete document.documentElement.dataset.theme;
});

describe("diagnostic SVG diagrams", () => {
  for (const id of DIAGRAM_IDS) {
    it(`${id} is accessible, expandable, and uses theme-inherited SVG paint in light and dark mode`, async () => {
      const user = userEvent.setup();
      for (const darkMode of [false, true]) {
        document.documentElement.dataset.theme = darkMode ? "dark" : "light";
        const view = render(<DiagnosticDiagram id={id} />);
        const svg = screen.getByRole("img");
        expect(svg).toHaveAttribute("aria-label");
        expect(svg).toHaveAttribute("aria-labelledby");
        expect(svg.querySelector("title")?.textContent).toBe(svg.getAttribute("aria-label"));
        expect(svg.querySelector("desc")?.textContent).toBeTruthy();
        expect(view.container.querySelector("details")).not.toHaveAttribute("open");

        const paintValues = Array.from(svg.querySelectorAll("[stroke], [fill]"))
          .flatMap((element) => [element.getAttribute("stroke"), element.getAttribute("fill")])
          .filter((value): value is string => value !== null);
        expect(paintValues.every((value) => value === "currentColor" || value === "none")).toBe(true);
        expect(svg.querySelector("img")).toBeNull();

        await user.click(screen.getByText(/View diagram:/));
        expect(view.container.querySelector("details")).toHaveAttribute("open");
        expect(view.container.querySelector("figcaption")?.textContent?.length).toBeGreaterThan(20);
        view.unmount();
      }
    });
  }

  it("attaches each guide only to a relevant model or physical inspection step", () => {
    expect(diagnosticTrees).toHaveLength(30);
    for (const tree of diagnosticTrees) {
      for (const node of Object.values(tree.nodes)) {
        if (node.type !== "question" || !node.diagramId) continue;
        expect(DIAGRAM_IDS).toContain(node.diagramId);
        const text = `${node.title} ${node.prompt}`;
        const stepText = `${text} ${(node.howToCheck ?? []).join(" ")}`;
        if (node.diagramId === "rating-plate-locations") {
          expect(stepText).toMatch(/model number|model family|model label|rating (?:plate|label)|serial number|E[-– ]?Nr|nameplate|manual.*exact.*model|exact.*model.*manual/i);
        } else if (node.diagramId === "water-inlet-screen") {
          expect(stepText).toMatch(/inlet|fill hose|water supply|supply tap|mesh screen/i);
        } else if (node.diagramId === "washer-drain-filter") {
          expect(stepText).toMatch(/filter|coin trap|impeller|pump access|drain pump/i);
          expect(text).not.toMatch(/\blisten(?:ing)?\b|\bhear\b/i);
        } else if (node.diagramId === "dishwasher-sump-filter") {
          expect(stepText).toMatch(/filter|sump|pump cover|impeller/i);
          expect(text).not.toMatch(/\blisten(?:ing)?\b|\bhear\b/i);
        } else if (node.diagramId === "dryer-airflow-vent") {
          expect(stepText).toMatch(/vent|airflow|lint|exhaust|duct/i);
        } else if (node.diagramId === "fridge-coils-airflow") {
          expect(stepText).toMatch(/airflow|coil|condenser|gasket|vent|warm fridge/i);
        } else if (node.diagramId === "oven-breaker-sensor") {
          expect(stepText).toMatch(/breaker|temperature|sensor|oven|gas/i);
        } else if (node.diagramId === "ac-filter-clearance") {
          expect(stepText).toMatch(/filter|clearance|air flow|outdoor|indoor|mini.spli/i);
        }
      }
    }

    for (const id of DIAGRAM_IDS.filter((diagramId) => diagramId !== "rating-plate-locations")) {
      expect(
        diagnosticTrees.some((tree) => Object.values(tree.nodes).some((node) => node.type === "question" && node.diagramId === id)),
        id,
      ).toBe(true);
    }
    const mideaWasher = diagnosticTrees.find((tree) => tree.id === "midea-washer-e10-e30");
    expect(mideaWasher?.nodes["q-second-check"]).toMatchObject({ diagramId: "water-inlet-screen" });
    const boschWasher = diagnosticTrees.find((tree) => tree.id === "bosch-washer-e18");
    expect(boschWasher?.nodes["q-pump-retest"]).not.toHaveProperty("diagramId");
    const whirlpoolDishwasher = diagnosticTrees.find((tree) => tree.id === "whirlpool-dishwasher-not-draining");
    expect(whirlpoolDishwasher?.nodes["q-pump-listen"]).not.toHaveProperty("diagramId");
  });
});
