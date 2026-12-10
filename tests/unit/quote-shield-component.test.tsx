import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuoteCheckTool } from "@/components/tools/QuoteCheckTool";

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");

function restoreClipboard() {
  if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
  else Reflect.deleteProperty(navigator, "clipboard");
}

async function chooseDrainBenchmark(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText("Appliance"), "washing-machine");
  await user.selectOptions(screen.getByLabelText("Suspected fault category"), "drain-pump");
}

async function addItem(user: ReturnType<typeof userEvent.setup>, description: string, amount: string) {
  await user.type(screen.getByLabelText("Line-item description"), description);
  await user.type(screen.getByLabelText("Amount (USD)", { selector: "#new-quote-line-amount" }), amount);
  await user.click(screen.getByRole("button", { name: /add item/i }));
}

afterEach(() => {
  restoreClipboard();
  vi.restoreAllMocks();
});

describe("Quote Shield component", () => {
  it("searches and selects an existing cited code, with a local guide and its source", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);

    await user.type(screen.getByLabelText("Search brand, appliance, or code"), "Bosch E18");
    const codePicker = screen.getByLabelText("Cited code guide");
    const option = await within(codePicker).findByRole("option", { name: /Bosch E18.*washing machine/i });
    await user.selectOptions(codePicker, (option as HTMLOptionElement).value);

    expect(screen.getByText(/This guide does not establish which part has failed/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open FaultFlow guide" })).toHaveAttribute("href", "/error-codes/bosch/e18");
    expect(screen.getByRole("link", { name: /Bosch.*source/i })).toHaveAttribute("href", expect.stringMatching(/^https:\/\//));

    await user.clear(screen.getByLabelText("Search brand, appliance, or code"));
    await user.type(screen.getByLabelText("Search brand, appliance, or code"), "Samsung 5E");
    expect(codePicker).toHaveValue((option as HTMLOptionElement).value);
    expect(within(codePicker).getByRole("option", { name: /Bosch E18.*washing machine/i })).toBeInTheDocument();
  });

  it("shows an honest no-match state when the code search has no cited options", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await user.type(screen.getByLabelText("Search brand, appliance, or code"), "not-a-real-code-xyz");
    expect(await screen.findByText(/No cited codes match this search/)).toBeInTheDocument();
    expect(within(screen.getByLabelText("Cited code guide")).getAllByRole("option")).toHaveLength(1);
  });

  it("adds, edits, and removes repeatable line items with 44px-plus targets", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    const itemizeButton = screen.getByRole("button", { name: "Itemize quote" });
    expect(itemizeButton).toHaveClass("min-h-[48px]");
    await user.click(itemizeButton);
    await addItem(user, "Diagnostic fee", "95");
    await addItem(user, "Drain pump", "180");

    const list = screen.getByRole("list", { name: "Quote line items" });
    expect(within(list).getAllByLabelText("Description")[0]).toHaveValue("Diagnostic fee");
    expect(screen.getByText("Itemized total: $275")).toBeInTheDocument();
    const remove = screen.getByRole("button", { name: "Remove Diagnostic fee" });
    expect(remove).toHaveClass("min-h-[44px]");
    await user.click(remove);
    expect(screen.queryByRole("button", { name: "Remove Diagnostic fee" })).not.toBeInTheDocument();
    expect(screen.getByText("Itemized total: $180")).toBeInTheDocument();
  });

  it("uses the sum of line items for benchmark fairness and the repair-vs-replace link", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await chooseDrainBenchmark(user);
    expect(screen.getByRole("heading", { name: "What People Actually Paid" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Itemize quote" }));
    await addItem(user, "Drain pump replacement", "300");
    await addItem(user, "Diagnostic fee", "95");

    expect(screen.getByText("Fair Price")).toBeInTheDocument();
    expect(screen.getByText("Itemized total: $395")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Compare repair vs. replacement/ })).toHaveAttribute(
      "href",
      "/fix-or-replace?repair=395&currency=USD",
    );
  });

  it("flags only the supported drain-code/control-board conflict and uses safe script wording", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await chooseDrainBenchmark(user);
    await user.type(screen.getByLabelText("Search brand, appliance, or code"), "Bosch E18");
    const codePicker = screen.getByLabelText("Cited code guide");
    const codeOption = await within(codePicker).findByRole("option", { name: /Bosch E18.*washing machine/i });
    await user.selectOptions(codePicker, (codeOption as HTMLOptionElement).value);
    await user.click(screen.getByRole("button", { name: "Itemize quote" }));
    await addItem(user, "Main Control Board", "480");

    expect(screen.getByRole("alert")).toHaveTextContent(/not supported by the cited code guide alone/i);
    expect(screen.getByText(/not a diagnosis or a finding that the technician is wrong/i)).toBeInTheDocument();
    expect(screen.getByText("Slightly High")).toBeInTheDocument();
    const script = screen.getByLabelText("Negotiation script");
    expect((script as HTMLTextAreaElement).value).toContain("Bosch E18");
    expect((script as HTMLTextAreaElement).value).toContain("USD 480.00");
    expect((script as HTMLTextAreaElement).value).toContain("Could you explain how each item relates to my exact model");
  });

  it("abstains from mismatch claims when there is no selected cited code and reports no narrow mismatch for unrelated items", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await user.click(screen.getByRole("button", { name: "Itemize quote" }));
    await addItem(user, "Control board replacement", "250");
    expect(screen.getByText(/No cited code guide is available.*no line-item mismatch is assessed/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search brand, appliance, or code"), "Bosch E18");
    const codePicker = screen.getByLabelText("Cited code guide");
    const codeOption = await within(codePicker).findByRole("option", { name: /Bosch E18.*washing machine/i });
    await user.selectOptions(codePicker, (codeOption as HTMLOptionElement).value);
    await user.clear(screen.getByLabelText("Description"));
    await user.type(screen.getByLabelText("Description"), "Thermostat replacement");
    expect(screen.getByText(/No narrowly defined mismatch was identified.*does not verify the diagnosis/i)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("copies the polite negotiation script and announces success", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<QuoteCheckTool />);
    await user.type(screen.getByLabelText(/Technician's quote total/), "300");

    const script = screen.getByLabelText("Negotiation script");
    expect((script as HTMLTextAreaElement).value).toContain("Could you explain how each item relates to my exact model");
    await user.click(screen.getByRole("button", { name: "Copy script" }));
    expect(writeText).toHaveBeenCalledWith((script as HTMLTextAreaElement).value);
    expect(screen.getByText("Negotiation script copied.")).toBeInTheDocument();
  });
});
