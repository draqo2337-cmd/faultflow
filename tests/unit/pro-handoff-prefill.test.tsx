import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QuoteCheckTool } from "@/components/tools/QuoteCheckTool";
import { WarrantyRightsTool } from "@/components/tools/WarrantyRightsTool";

afterEach(() => {
  window.history.pushState({}, "", "/");
});

describe("Pro Handoff tool prefill", () => {
  it("prefills supported appliance and diagnostic context in quote-check but does not guess a fault or quote", async () => {
    window.history.pushState({}, "", "/tools/quote-check?appliance=dishwasher&brand=Bosch&code=E24%20%2F%20E25&currency=EUR");
    render(<QuoteCheckTool />);

    await waitFor(() => expect(screen.getByLabelText("Appliance")).toHaveValue("dishwasher"));
    expect(screen.getByLabelText("Suspected fault category")).toHaveValue("");
    expect(screen.getByLabelText(/Technician's quote/)).toHaveValue(null);
    await waitFor(() => expect(screen.getAllByRole("combobox").some((select) => (select as HTMLSelectElement).value === "EUR")).toBe(true));
    expect(screen.getByText(/Bosch · E24 \/ E25\. Choose the repair category/)).toBeInTheDocument();
  });

  it("prefills warranty market and diagnostic facts only, leaving purchase and warranty dates blank", async () => {
    window.history.pushState({}, "", "/tools/warranty-rights?region=UK&brand=AEG&appliance=washing-machine&issue=AEG%20E20%20drainage&purchaseDate=2024-01-01&warrantyEndDate=2030-01-01");
    render(<WarrantyRightsTool />);

    await waitFor(() => expect(screen.getByLabelText("Region")).toHaveValue("UK"));
    expect(screen.getByLabelText("Brand")).toHaveValue("AEG");
    expect(screen.getByLabelText("Appliance type")).toHaveValue("Washing machine");
    expect(screen.getByLabelText("Issue summary")).toHaveValue("AEG E20 drainage");
    expect(screen.getByLabelText("Purchase date")).toHaveValue("");
    expect(screen.getByLabelText(/Warranty end date/)).toHaveValue("");
    expect(screen.getByLabelText("UK nation (for the general time-limit estimate)")).toHaveValue("");
    expect(screen.getByText(/Diagnostic context was carried over/)).toBeInTheDocument();
  });

  it("does not label a region-only warranty prefill as diagnostic context", async () => {
    window.history.pushState({}, "", "/tools/warranty-rights?region=UK");
    render(<WarrantyRightsTool />);

    await waitFor(() => expect(screen.getByLabelText("Region")).toHaveValue("UK"));
    expect(screen.queryByText(/Diagnostic context was carried over/)).not.toBeInTheDocument();
  });
});
