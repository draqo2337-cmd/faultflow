import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WarrantyRightsTool } from "@/components/tools/WarrantyRightsTool";

afterEach(() => vi.restoreAllMocks());

describe("WarrantyRightsTool", () => {
  it("renders a neutral server-side shell before the client initializes its date", () => {
    const markup = renderToString(<WarrantyRightsTool />);
    expect(markup).toContain("Choose a region and enter a purchase date");
  });

  it("starts with a useful empty state and a disabled generator", () => {
    render(<WarrantyRightsTool />);
    expect(screen.getByText(/choose a region and enter a purchase date/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /generate claim email/i })).toBeDisabled();
  });

  it("shows UK nation-specific guidance and generates a polite claim email", async () => {
    const user = userEvent.setup();
    render(<WarrantyRightsTool />);

    await user.selectOptions(screen.getByLabelText("Region"), "UK");
    await user.selectOptions(screen.getByLabelText(/uk nation/i), "Scotland");
    await user.type(screen.getByLabelText("Purchase date"), "2022-12-06");
    await user.type(screen.getByLabelText("Brand"), "Bosch");
    await user.selectOptions(screen.getByLabelText("Appliance type"), "Dishwasher");
    await user.type(screen.getByLabelText("Issue summary"), "It does not drain.");

    expect(screen.getByText(/general uk claim period/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /legislation.gov.uk/i })).toHaveAttribute(
      "href",
      "https://www.legislation.gov.uk/ukpga/2015/15/notes/paragraph/105",
    );

    screen.getByRole("button", { name: /generate claim email/i }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { name: /a clear, polite request/i })).toBeInTheDocument();
    expect(screen.getByText(/Subject: Warranty and repair request/)).toHaveTextContent("It does not drain.");
    expect(screen.getByText(/statutory consumer rights can be separate/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /copy email/i })).toBeInTheDocument();
  });

  it("copies the current generated email and announces success", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<WarrantyRightsTool />);

    await user.selectOptions(screen.getByLabelText("Region"), "US");
    await user.type(screen.getByLabelText("Purchase date"), "2026-01-10");
    await user.type(screen.getByLabelText("Brand"), "GE");
    await user.selectOptions(screen.getByLabelText("Appliance type"), "Refrigerator & freezer");
    await user.type(screen.getByLabelText("Issue summary"), "The refrigerator is not cooling.");
    await user.click(screen.getByRole("button", { name: /generate claim email/i }));
    await user.click(screen.getByRole("button", { name: /copy email/i }));

    expect(writeText).toHaveBeenCalledOnce();
    expect(writeText.mock.calls[0]?.[0]).toContain("GE Refrigerator & freezer");
    expect(writeText.mock.calls[0]?.[0]).toContain("The refrigerator is not cooling.");
    expect(screen.getByRole("status")).toHaveTextContent("Email copied to your clipboard.");
  });

  it("keeps card guidance conditional and provides a manual-copy fallback", async () => {
    const user = userEvent.setup();
    const execCommand = vi.fn(() => true);
    Object.defineProperty(document, "execCommand", { configurable: true, value: execCommand });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    render(<WarrantyRightsTool />);

    await user.selectOptions(screen.getByLabelText("Region"), "Asia/Other");
    await user.type(screen.getByLabelText("Purchase date"), "2026-01-10");
    await user.type(screen.getByLabelText("Brand"), "Midea");
    await user.selectOptions(screen.getByLabelText("Appliance type"), "Microwave");
    await user.type(screen.getByLabelText("Issue summary"), "It will not heat.");
    await user.click(screen.getByLabelText(/paid with a credit card/i));

    expect(screen.getByText(/some cards may offer additional benefits/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /generate claim email/i }));
    await user.click(screen.getByRole("button", { name: /copy email/i }));
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(screen.getByRole("status")).toHaveTextContent("Email copied to your clipboard.");
    expect(screen.getByText(/card issuer’s current benefits/i)).toBeInTheDocument();
  });

  it("disables generation when the purchase date is in the future", async () => {
    const user = userEvent.setup();
    render(<WarrantyRightsTool />);

    await user.selectOptions(screen.getByLabelText("Region"), "US");
    await user.type(screen.getByLabelText("Purchase date"), "2099-01-01");
    await user.type(screen.getByLabelText("Brand"), "GE");
    await user.selectOptions(screen.getByLabelText("Appliance type"), "Dishwasher");
    await user.type(screen.getByLabelText("Issue summary"), "It does not drain.");

    expect(screen.getByText(/enter a valid purchase date that is not in the future/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /generate claim email/i })).toBeDisabled();
  });

  it("announces manual-copy instructions when the browser rejects its clipboard fallback", async () => {
    const user = userEvent.setup();
    const execCommand = vi.fn(() => { throw new Error("Clipboard access denied"); });
    Object.defineProperty(document, "execCommand", { configurable: true, value: execCommand });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    render(<WarrantyRightsTool />);

    await user.selectOptions(screen.getByLabelText("Region"), "US");
    await user.type(screen.getByLabelText("Purchase date"), "2026-01-10");
    await user.type(screen.getByLabelText("Brand"), "GE");
    await user.selectOptions(screen.getByLabelText("Appliance type"), "Dishwasher");
    await user.type(screen.getByLabelText("Issue summary"), "The dishwasher is leaking.");
    await user.click(screen.getByRole("button", { name: /generate claim email/i }));
    await user.click(screen.getByRole("button", { name: /copy email/i }));

    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(screen.getByRole("status")).toHaveTextContent(/automatic copying is unavailable/i);
  });
});
