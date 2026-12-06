import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RepairCostWidget } from "@/components/tools/RepairCostWidget";

afterEach(() => vi.unstubAllGlobals());

function aggregateResponse(overrides: Record<string, unknown> = {}) {
  return new Response(JSON.stringify({
    appliance: "washing-machine",
    faultCategory: "drain-pump",
    country: "US",
    city: null,
    currency: "USD",
    count: 2,
    median: 120,
    min: 80,
    max: 160,
    earlyData: true,
    ...overrides,
  }), { status: 200, headers: { "content-type": "application/json" } });
}

describe("RepairCostWidget", () => {
  it("shows early-data context and calls only the same-origin aggregate endpoint", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return aggregateResponse();
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<RepairCostWidget appliance="washing-machine" faultCategory="drain-pump" brand="bosch" errorCode="E18" />);

    expect(await screen.findByText(/Early data: 2 reports so far/i)).toBeInTheDocument();
    expect(screen.getByText(/Exact price statistics are hidden until at least five reports are available/i)).toBeInTheDocument();
    expect(screen.queryByText("Median")).not.toBeInTheDocument();
    expect(screen.getByText(/separate from published benchmark ranges/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/repair-costs?"),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    const requestedUrl = String(fetchMock.mock.calls[0]?.[0]);
    expect(requestedUrl).toContain("appliance=washing-machine");
    expect(requestedUrl).toContain("faultCategory=drain-pump");
    expect(requestedUrl).toContain("brand=bosch");
    expect(requestedUrl).toContain("errorCode=E18");
    expect(requestedUrl).not.toMatch(/nickname|email|phone|address|voterHash/i);
  });

  it("submits only the intended anonymous city-cost fields and refreshes aggregates", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "POST") {
        return new Response(JSON.stringify({ success: true }), { status: 201 });
      }
      return aggregateResponse({ count: 0, median: null, min: null, max: null, earlyData: true });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<RepairCostWidget appliance="washing-machine" faultCategory="drain-pump" brand="bosch" errorCode="E18" />);

    await user.type(screen.getByLabelText(/City \(optional for lookup\)/i), "North Bay");
    await user.click(screen.getByText("Log what you paid"));
    await user.type(screen.getByLabelText(/Amount paid \(USD\)/i), "185.25");
    await user.selectOptions(screen.getByLabelText("Work type"), "PRO");
    await user.click(screen.getByRole("button", { name: "Submit anonymous report" }));

    expect(await screen.findByText(/Thanks\. Your anonymous report was recorded/i)).toBeInTheDocument();
    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(true));
    const submission = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
    expect(submission?.[0]).toBe("/api/repair-costs");
    const payload = JSON.parse(String(submission?.[1]?.body)) as Record<string, unknown>;
    expect(payload).toEqual({
      appliance: "washing-machine",
      brand: "bosch",
      faultCategory: "drain-pump",
      errorCode: "E18",
      city: "North Bay",
      country: "US",
      currency: "USD",
      amount: 185.25,
      diyOrPro: "PRO",
    });
    expect(JSON.stringify(payload)).not.toMatch(/nickname|email|phone|address|modelNumber|ip|voterHash/i);
  });
});
