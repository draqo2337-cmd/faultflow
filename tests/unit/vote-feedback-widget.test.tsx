import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VoteFeedbackWidget } from "@/components/diagnostic/VoteFeedbackWidget";
import { MIN_REPORTS_FOR_STATS } from "@/lib/diagnostics/stats";

const TREE_ID = "bosch-washer-e18";
const NODE_ID = "r-filter-cleaned";

function statsPayload(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    treeId: TREE_ID,
    nodeId: NODE_ID,
    totalReports: 0,
    minReportsRequired: MIN_REPORTS_FOR_STATS,
    hasSufficientData: false,
    fixRatePercent: null,
    confidenceLevel: "insufficient_data",
    needsEditorialReview: false,
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

async function renderWidget(): Promise<void> {
  render(<VoteFeedbackWidget treeId={TREE_ID} nodeId={NODE_ID} />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Yes, fixed it" })).toBeEnabled());
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith("/api/votes")) return jsonResponse(statsPayload());
    throw new Error(`Unexpected test fetch: ${url}`);
  }));
});

describe("VoteFeedbackWidget", () => {
  it("shows the threshold message while the sample is too small", async () => {
    await renderWidget();
    expect(screen.getByText(/No community reports yet — be the first to share if this worked/i)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${MIN_REPORTS_FOR_STATS} valid, deduplicated community reports`, "i"))).toBeInTheDocument();
    expect(screen.queryByText(/reported fixed/i)).not.toBeInTheDocument();
  });

  it("uses singular and plural live report copy without exposing a percentage below threshold", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(statsPayload({ totalReports: 1 }))));
    await renderWidget();
    expect(screen.getByText(/1 community report so far/i)).toBeInTheDocument();
    expect(screen.queryByText(/reported fixed/i)).not.toBeInTheDocument();
  });

  it("shows a plural live count for a nonzero sample below the threshold", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(statsPayload({ totalReports: 3 }))));
    await renderWidget();
    expect(screen.getByText(/3 community reports so far/i)).toBeInTheDocument();
    expect(screen.queryByText(/reported fixed/i)).not.toBeInTheDocument();
  });

  it("submits a real vote with optional cost and shows the thank-you state", async () => {
    const user = userEvent.setup();
    await renderWidget();
    await user.type(screen.getByLabelText(/Actual repair cost/i), "25.50");
    await user.selectOptions(screen.getByLabelText(/Currency/i), "GBP");
    await user.click(screen.getByRole("button", { name: "Yes, fixed it" }));

    await waitFor(() => expect(screen.getByText(/Thank you/i)).toBeInTheDocument());
    const postCall = (fetch as ReturnType<typeof vi.fn>).mock.calls.find(([, init]) => (init as RequestInit).method === "POST");
    expect(JSON.parse((postCall?.[1] as RequestInit).body as string)).toEqual({
      treeId: TREE_ID,
      nodeId: NODE_ID,
      fixed: true,
      actualCost: 25.5,
      currency: "GBP",
      honeypot: "",
    });
  });

  it("surfaces a duplicate-vote message without switching to the thank-you state", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const isPost = (init?.method ?? (input instanceof Request ? input.method : "GET")) === "POST";
      if (url.startsWith("/api/votes") && !isPost) {
        return jsonResponse(statsPayload());
      }
      return jsonResponse({ code: "DUPLICATE_VOTE", error: "already reported" }, 409);
    }));
    const user = userEvent.setup();
    await renderWidget();
    await user.click(screen.getByRole("button", { name: "No, still broken" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/already shared feedback/i);
    expect(screen.getByRole("button", { name: "Yes, fixed it" })).toBeInTheDocument();
  });

  it("reveals community statistics only above the threshold", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(statsPayload({ totalReports: 32, hasSufficientData: true, fixRatePercent: 84, confidenceLevel: "moderate" }))));
    await renderWidget();
    expect(await screen.findByText(/84% reported fixed/)).toBeInTheDocument();
    expect(screen.getByText(/32 deduplicated community reports/i)).toBeInTheDocument();
    expect(screen.getByText(/Moderate confidence/i)).toBeInTheDocument();
  });

  it("does not send a cost without a currency and blocks invalid cost input", async () => {
    const user = userEvent.setup();
    await renderWidget();
    await user.type(screen.getByLabelText(/Actual repair cost/i), "-4");
    await user.click(screen.getByRole("button", { name: "Yes, fixed it" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/between 0 and 100,000/i);
    expect((fetch as ReturnType<typeof vi.fn>).mock.calls.filter(([, init]) => (init as RequestInit).method === "POST")).toHaveLength(0);
  });
});
