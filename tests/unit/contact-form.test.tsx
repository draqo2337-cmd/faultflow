import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ContactForm } from "@/components/contact/ContactForm";

function jsonResponse(body: unknown, status = 201): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("ContactForm", () => {
  it("offers all requested categories and posts a valid form with optional contact details", async () => {
    const fetchMock = vi.fn(async (...args: [RequestInfo | URL, RequestInit?]) => {
      expect(args[0]).toBe("/api/contact");
      return jsonResponse({ success: true });
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<ContactForm />);

    expect(screen.getByRole("option", { name: "Report a Content Issue" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Request a Model/Error Code" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "General Feedback" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/)).not.toBeRequired();
    expect(screen.getByLabelText("Message")).toHaveAttribute("minLength", "20");

    await user.selectOptions(screen.getByLabelText("What is this about?"), "model_request");
    await user.type(screen.getByLabelText(/Appliance brand/), "Bosch");
    await user.type(screen.getByLabelText(/Model or error code/), "E18");
    await user.type(screen.getByLabelText("Message"), "Please add the E18 code for this appliance series.");
    await user.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/saved for review/i));
    expect(fetchMock).toHaveBeenCalledWith("/api/contact", expect.objectContaining({ method: "POST" }));
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<string, unknown>;
    expect(body).toMatchObject({ category: "model_request", email: "", applianceBrand: "Bosch", modelOrCode: "E18" });
    expect(body.message).toContain("Please add the E18 code");
  });

  it("shows a retry message when the server rejects the submission", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ code: "RATE_LIMITED" }, 429)));
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.selectOptions(screen.getByLabelText("What is this about?"), "general_feedback");
    await user.type(screen.getByLabelText("Message"), "A detailed note that is long enough to pass the form validation.");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Too many messages/i);
  });

  it("announces a connection failure instead of leaving the form in a sending state", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network unavailable"); }));
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.selectOptions(screen.getByLabelText("What is this about?"), "general_feedback");
    await user.type(screen.getByLabelText("Message"), "A detailed note that is long enough to pass the form validation.");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);
    expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled();
  });
});
