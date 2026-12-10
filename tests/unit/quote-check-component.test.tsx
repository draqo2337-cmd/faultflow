import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { QuoteCheckTool } from "@/components/tools/QuoteCheckTool";
import { REPAIR_FAULTS, REPAIR_QUESTIONS } from "@/data/repair-benchmarks";
import { MarketProvider, MARKET_STORAGE_KEY } from "@/lib/market/market-context";

async function choose(user: ReturnType<typeof userEvent.setup>, appliance: string, fault: string) {
  await user.selectOptions(screen.getByLabelText("Appliance"), appliance);
  await user.selectOptions(screen.getByLabelText("Suspected fault category"), fault);
}

describe("QuoteCheckTool", () => {
  it("starts with an accessible empty state and labeled controls", () => {
    render(<QuoteCheckTool />);
    expect(screen.getByLabelText("Appliance")).toBeInTheDocument();
    expect(screen.getByLabelText("Suspected fault category")).toBeInTheDocument();
    expect(screen.getByLabelText("Currency")).toHaveValue("USD");
    expect(screen.getByText(/Choose an appliance and fault category/)).toBeInTheDocument();
    expect(screen.getByText(/Choose a fault category to see three specific questions/)).toBeInTheDocument();
  });

  it("offers at least ten fault categories and discloses benchmark coverage up front", () => {
    render(<QuoteCheckTool />);
    expect(REPAIR_FAULTS.length).toBeGreaterThanOrEqual(10);
    for (const fault of ["water-inlet-valve", "water-leak-hose", "drum-bearings", "door-seal-gasket"] as const) {
      expect(REPAIR_QUESTIONS[fault]).toHaveLength(3);
    }
    expect(screen.getByText(/Published benchmarks cover .* appliance\/fault combinations/)).toBeInTheDocument();
  });

  it("defers the optional cited-code catalog until its search field is focused", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    const codeSelect = screen.getByLabelText("Cited code guide");
    expect(within(codeSelect).getAllByRole("option")).toHaveLength(1);

    const search = screen.getByLabelText("Search brand, appliance, or code");
    await user.click(search);
    await user.type(search, "Bosch E18");
    expect(await screen.findByRole("option", { name: /Bosch E18/i })).toBeInTheDocument();
  });

  it("uses the saved market currency without converting an entered quote", async () => {
    window.localStorage.setItem(MARKET_STORAGE_KEY, "UK");
    render(<MarketProvider><QuoteCheckTool /></MarketProvider>);

    await waitFor(() => expect(screen.getByLabelText("Currency")).toHaveValue("GBP"));
    expect(screen.getByLabelText(/Technician's quote/)).toHaveValue(null);
  });

  it("shows the sourced range and a fair verdict at the upper boundary", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await choose(user, "washing-machine", "drain-pump");
    const quote = screen.getByLabelText(/Technician's quote/);
    await user.type(quote, "441");

    expect(screen.getByText(/\$338–\$441/)).toBeInTheDocument();
    expect(screen.getByText("Fair Price")).toBeInTheDocument();
    expect(screen.getAllByText(/214 completed jobs/)).toHaveLength(2);
    expect(screen.getByRole("link", { name: /Appliance Repair Cost by Part/ })).toHaveAttribute(
      "href",
      "https://bozmanfix.com/appliance-repair-parts-cost/",
    );
  });

  it("handles a zero quote and preserves it in the calculator link", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await choose(user, "washing-machine", "drain-pump");
    await user.type(screen.getByLabelText(/Technician's quote/), "0");

    expect(screen.getByText("Fair Price")).toBeInTheDocument();
    expect(screen.getByText(/well below the published guide/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Compare repair vs. replacement/ })).toHaveAttribute(
      "href",
      "/fix-or-replace?repair=0&currency=USD",
    );
  });

  it("clears the old numeric amount when currency changes and announces re-entry", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await choose(user, "washing-machine", "drain-pump");
    const quote = screen.getByLabelText(/Technician's quote/);
    await user.type(quote, "400");
    expect(quote).toHaveValue(400);

    await user.selectOptions(screen.getByLabelText("Currency"), "GBP");
    expect(quote).toHaveValue(null);
    expect(screen.getByText(/Currency changed\. Re-enter your quote.*not converted/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Compare repair vs. replacement/ })).not.toBeInTheDocument();
  });

  it("supports keyboard focus and operation through the native form fields", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);

    await user.tab();
    expect(screen.getByLabelText("Appliance")).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Suspected fault category")).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Currency")).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Search brand, appliance, or code")).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Cited code guide")).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Enter one total" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Itemize quote" })).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText(/Technician's quote/)).toHaveFocus();
    await user.keyboard("250");
    expect(screen.getByLabelText(/Technician's quote/)).toHaveValue(250);
  });

  it("distinguishes slightly-high and red-flag values", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await choose(user, "washing-machine", "drain-pump");
    const quote = screen.getByLabelText(/Technician's quote/);

    await user.type(quote, "450");
    expect(screen.getByText("Slightly High")).toBeInTheDocument();

    await user.clear(quote);
    await user.type(quote, "600");
    expect(screen.getByText("Red Flag — Get a 2nd Opinion")).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Quote comparison" })).getByText(/not proof of overcharging/i),
    ).toBeInTheDocument();
  });

  it("updates its guide when currency changes and does not convert source prices", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await choose(user, "washing-machine", "drain-pump");
    expect(screen.getByText(/\$338–\$441/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Currency"), "GBP");
    expect(screen.getByText(/£130–£170/)).toBeInTheDocument();
    expect(screen.getByText(/Composed guide/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Currency"), "EUR");
    expect(screen.getByText(/€200–€350/)).toBeInTheDocument();
    expect(screen.getByText(/Austria-specific total-cost guide/)).toBeInTheDocument();
  });

  it("shows no benchmark for unsupported combinations instead of an invented price", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await choose(user, "microwave", "drain-pump");
    await user.selectOptions(screen.getByLabelText("Currency"), "EUR");
    await user.type(screen.getByLabelText(/Technician's quote/), "900");

    expect(screen.getByText("No reliable benchmark for this selection")).toBeInTheDocument();
    expect(screen.getByText(/will not guess or convert prices/i)).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Quote comparison" })).queryByText(
        /^(Fair Price|Slightly High|Red Flag — Get a 2nd Opinion)$/,
      ),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Compare repair vs. replacement/ })).toHaveAttribute(
      "href",
      "/fix-or-replace?repair=900&currency=EUR",
    );
  });

  it("shows exactly three specific technical questions for the selected fault", async () => {
    const user = userEvent.setup();
    render(<QuoteCheckTool />);
    await choose(user, "refrigerator", "control-board");

    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText(/What readings or tests point to the board/)).toBeInTheDocument();
    expect(screen.getByText(/Does the quote cover the part, labor, call-out/)).toBeInTheDocument();
  });
});
