import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("qrcode.react", () => ({
  QRCodeSVG: ({ value, title }: { value: string; title?: string }) => (
    <svg role="img" aria-label={title} data-value={value}><title>{title}</title></svg>
  ),
}));

import { ApplianceQrSticker } from "@/components/tools/ApplianceQrSticker";
import type { PassportAppliance } from "@/lib/tools/appliance-passport";

const appliance: PassportAppliance = {
  id: "qr-test",
  nickname: "Private kitchen fridge",
  brand: "bosch",
  applianceType: "refrigerator",
  modelNumber: "KIR31AFE0G",
  purchaseDate: "2022-01-01",
  completedTasks: {},
};

let originalPrint: PropertyDescriptor | undefined;

afterEach(() => {
  if (originalPrint) Object.defineProperty(window, "print", originalPrint);
  else Reflect.deleteProperty(window, "print");
  vi.restoreAllMocks();
});

beforeEach(() => {
  originalPrint = Object.getOwnPropertyDescriptor(window, "print");
  Object.defineProperty(window, "print", { configurable: true, value: vi.fn() });
});

describe("ApplianceQrSticker", () => {
  it("prints a self-contained SVG label with a local, nickname-free model link", async () => {
    const user = userEvent.setup();
    const { container } = render(<ApplianceQrSticker appliance={appliance} />);

    const printButton = screen.getByRole("button", { name: "Print QR sticker for Private kitchen fridge" });
    expect(printButton.className).toContain("min-h-[44px]");
    await user.click(printButton);
    await waitFor(() => expect(window.print).toHaveBeenCalledOnce());
    expect(document.body).toHaveClass("faultflow-printing-label");

    const label = screen.getByRole("article", { name: "Printable QR appliance label for Private kitchen fridge" });
    expect(label.closest(".faultflow-print-ancestor")).not.toBeNull();
    expect(container.querySelector(".faultflow-print-hidden")).not.toBeNull();
    expect(label).toHaveTextContent("Private kitchen fridge");
    expect(label).toHaveTextContent("Bosch · KIR31AFE0G");
    expect(label).toHaveTextContent(/maintenance reminder/i);
    const qr = container.querySelector("svg[data-value]");
    expect(qr).not.toBeNull();
    const encodedUrl = new URL(qr?.getAttribute("data-value") ?? "");
    expect(encodedUrl.origin).toBe(window.location.origin);
    expect(encodedUrl.pathname).toBe("/tools/model-finder");
    expect(encodedUrl.searchParams.get("brand")).toBe("bosch");
    expect(encodedUrl.searchParams.get("appliance")).toBe("refrigerator");
    expect(encodedUrl.searchParams.get("model")).toBe("KIR31AFE0G");
    expect(encodedUrl.href).not.toContain(appliance.nickname);

    window.dispatchEvent(new Event("afterprint"));
    await waitFor(() => expect(document.body).not.toHaveClass("faultflow-printing-label"));
    expect(container.querySelector(".faultflow-print-hidden, .faultflow-print-ancestor")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(/print dialog closed/i);
  });
});
