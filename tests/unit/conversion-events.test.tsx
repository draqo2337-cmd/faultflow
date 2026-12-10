import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DiagnosticEngine } from "@/components/diagnostic/DiagnosticEngine";
import { ErrorCodeViewEvent } from "@/components/analytics/ErrorCodeViewEvent";
import { EmergencyMode } from "@/components/emergency/EmergencyMode";
import { BlinkCounter } from "@/components/tools/BlinkCounter";
import { QuoteCheckTool } from "@/components/tools/QuoteCheckTool";
import { lgWasherUe } from "@/data/trees/lg-washer-ue";
import { CONSENT_POLICY_VERSION, CONSENT_STORAGE_KEY } from "@/lib/privacy/consent-storage";

function sentEventNames(): string[] {
  const calls = (window.gtag as ReturnType<typeof vi.fn>).mock.calls as unknown[][];
  return calls.filter((call) => call[0] === "event").map((call) => call[1] as string);
}

beforeEach(() => {
  window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({
    policyVersion: CONSENT_POLICY_VERSION,
    personalization: "granted",
    ccpaOptOut: false,
  }));
  window.gtag = vi.fn();
});

describe("conversion event lifecycle hooks", () => {
  it("fires diagnostic completion only at a terminal outcome", async () => {
    const user = userEvent.setup();
    const start = lgWasherUe.nodes[lgWasherUe.startNodeId];
    if (!start || start.type !== "question") throw new Error("Expected a question at the start of the LG diagnostic.");
    render(<DiagnosticEngine tree={lgWasherUe} />);
    expect(sentEventNames()).toEqual([]);

    let nextNodeId = start.options[0]?.nextNodeId;
    if (!nextNodeId) throw new Error("Expected a diagnostic branch.");
    await user.click(screen.getByRole("button", { name: start.options[0]!.label }));
    let node = lgWasherUe.nodes[nextNodeId];
    if (!node) throw new Error(`Expected a registered node at ${nextNodeId}`);
    while (node.type === "safety_gate" || node.type === "question") {
      if (node.type === "safety_gate") {
        for (const item of node.checklistItems.filter((check) => check.required)) {
          await user.click(screen.getByRole("checkbox", { name: item.label }));
        }
        nextNodeId = node.nextNodeId;
        await user.click(screen.getByRole("button", { name: /continue/i }));
      } else {
        const option = node.options[0];
        if (!option) throw new Error(`Expected an option at ${node.id}`);
        nextNodeId = option.nextNodeId;
        await user.click(screen.getByRole("button", { name: option.label }));
      }
      const nextNode = lgWasherUe.nodes[nextNodeId];
      if (!nextNode) throw new Error(`Expected a registered node at ${nextNodeId}`);
      node = nextNode;
    }

    await waitFor(() => expect(sentEventNames()).toEqual(["diagnostic_tree_completed"]));
    expect((window.gtag as ReturnType<typeof vi.fn>).mock.calls.find((call) => call[0] === "event")).toEqual([
      "event",
      "diagnostic_tree_completed",
    ]);
  });

  it("fires the quote event only after explicit comparison with valid inputs", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    expect(screen.getByRole("button", { name: "Compare quote" })).toBeDisabled();
    await user.selectOptions(screen.getByLabelText("Appliance"), "washing-machine");
    await user.selectOptions(screen.getByLabelText("Suspected fault category"), "drain-pump");
    await user.type(screen.getByLabelText(/Technician's quote/), "400");
    expect(sentEventNames()).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Compare quote" }));
    await waitFor(() => expect(sentEventNames()).toEqual(["quote_check_submitted"]));
    const eventCall = (window.gtag as ReturnType<typeof vi.fn>).mock.calls.find((call) => call[0] === "event");
    expect(eventCall).toEqual(["event", "quote_check_submitted"]);
    expect(JSON.stringify(eventCall)).not.toContain("400");
  });

  it("fires the code-view event only for an individual guide component and sends no key", async () => {
    const view = render(<ErrorCodeViewEvent eventKey="bosch:E18" />);
    await waitFor(() => expect(sentEventNames()).toEqual(["error_code_viewed"]));
    expect((window.gtag as ReturnType<typeof vi.fn>).mock.calls.find((call) => call[0] === "event")).toEqual([
      "event",
      "error_code_viewed",
    ]);
    view.unmount();
    expect(sentEventNames()).toEqual(["error_code_viewed"]);
  });

  it("deduplicates blink use within the tool session after the first recorded tap", async () => {
    const user = userEvent.setup();
    render(<BlinkCounter />);
    const tap = screen.getByRole("button", { name: /tap every time the light blinks/i });
    await user.click(tap);
    await user.click(tap);
    expect(sentEventNames()).toEqual(["blink_counter_used"]);
  });

  it("fires the emergency event only after a scenario reveals its checklist, without the scenario name", async () => {
    const user = userEvent.setup();
    render(<EmergencyMode />);
    expect(sentEventNames()).toEqual([]);
    await user.click(screen.getByRole("button", { name: /Active water leak or flooding/i }));
    await waitFor(() => expect(sentEventNames()).toEqual(["emergency_guide_opened"]));
    const eventCall = (window.gtag as ReturnType<typeof vi.fn>).mock.calls.find((call) => call[0] === "event");
    expect(eventCall).toEqual(["event", "emergency_guide_opened"]);
    expect(JSON.stringify(eventCall)).not.toContain("water-leak");
  });
});
