import { render, screen, waitFor } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import ModelFinderPage, { metadata } from "@/app/tools/model-finder/page";
import { ModelFinderTool, type ModelFinderCode } from "@/components/tools/ModelFinderTool";
import { errorCodes } from "@/data/error-codes";
import { MarketProvider, useMarket } from "@/lib/market/market-context";

afterEach(() => window.history.replaceState({}, "", "/"));

const sampleCodes: readonly ModelFinderCode[] = [
  { brand: "bosch", appliance: "washing-machine", code: "E18", title: "Washer not draining", href: "/error-codes/bosch/e18", meaning: "Drainage fault described by the source.", sourceTitle: "Bosch washer manual", sourcePublisher: "Bosch", sourceUrl: "https://www.bosch-home.com/support" },
  { brand: "bosch", appliance: "washing-machine", code: "E23", title: "Water protection warning", href: "/error-codes/bosch/e23", meaning: "Water-protection alert described by the source.", sourceTitle: "Bosch service guide", sourcePublisher: "Bosch", sourceUrl: "https://www.bosch-home.com/service" },
  { brand: "smeg", appliance: "dishwasher", code: "E01", title: "Overflow protection", href: "/error-codes/smeg/e01", meaning: "Overflow-protection fault described by the source.", sourceTitle: "Smeg manual", sourcePublisher: "Smeg", sourceUrl: "https://www.smeg.com/support" },
];

function MarketChanger() {
  const { market, marketReady, setMarket } = useMarket();
  return <button type="button" disabled={!marketReady} onClick={() => setMarket("UK")}>Set market from {market} to UK</button>;
}

describe("Model Finder route", () => {
  it("provides a canonical route and renders the interactive tool", () => {
    expect(metadata.alternates).toMatchObject({ canonical: "/tools/model-finder" });
    render(<ModelFinderPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Where is my appliance model number?" })).toBeInTheDocument();
    expect(screen.getByLabelText("Appliance type")).toBeInTheDocument();
    expect(screen.getByLabelText("Brand")).toBeInTheDocument();
    expect(screen.getByLabelText("Model number")).toBeInTheDocument();
  });

  it("passes manufacturer citation metadata from the catalog into the issue-reference panel", async () => {
    const user = userEvent.setup();
    render(<ModelFinderPage />);
    await user.selectOptions(screen.getByLabelText("Appliance type"), "washing-machine");
    await user.selectOptions(screen.getByLabelText("Brand"), "bosch");
    expect(screen.getByRole("heading", { name: "Source-cited issue references" })).toBeInTheDocument();
    const citedLinks = screen.getAllByRole("link").filter((link) =>
      link.getAttribute("href")?.startsWith("https://"),
    );
    expect(citedLinks.length).toBeGreaterThan(0);
    const sourceEntry = errorCodes.find((entry) => entry.brand === "bosch" && entry.appliance === "washing-machine");
    expect(citedLinks.some((link) => link.getAttribute("href") === sourceEntry?.source.url)).toBe(true);
  });
});

describe("ModelFinderTool", () => {
  it("hydrates validated brand, appliance, and model query parameters in the client", async () => {
    window.history.replaceState({}, "", "/tools/model-finder?brand=bosch&appliance=washing-machine&model=WGG244A0GB");
    render(<ModelFinderTool codes={sampleCodes} />);
    expect(await screen.findByLabelText("Brand")).toHaveValue("bosch");
    expect(screen.getByLabelText("Appliance type")).toHaveValue("washing-machine");
    expect(screen.getByLabelText("Model number")).toHaveValue("WGG244A0GB");
  });

  it("hydrates query-prefilled form values without an SSR mismatch", async () => {
    window.history.replaceState({}, "", "/tools/model-finder?brand=bosch&appliance=washing-machine&model=WGG244A0GB");
    const container = document.createElement("div");
    container.innerHTML = renderToString(<ModelFinderTool codes={sampleCodes} />);
    const recoverableErrors: unknown[] = [];
    const root = hydrateRoot(container, <ModelFinderTool codes={sampleCodes} />, {
      onRecoverableError: (error) => recoverableErrors.push(error),
    });

    await waitFor(() => expect(container.querySelector<HTMLSelectElement>('select[aria-label="Brand"]')?.value).toBe("bosch"));
    expect(container.querySelector<HTMLInputElement>('input[aria-label="Model number"]')?.value).toBe("WGG244A0GB");
    expect(recoverableErrors).toEqual([]);
    root.unmount();
  });

  it("uses a recognized model to show qualified manufacturer guidance and related links", async () => {
    const user = userEvent.setup();
    render(<ModelFinderTool codes={sampleCodes} />);
    await user.type(screen.getByLabelText("Model number"), "WGG244A0GB");

    expect(screen.getByLabelText("Brand")).toHaveValue("bosch");
    expect(screen.getByLabelText("Appliance type")).toHaveValue("washing-machine");
    expect(screen.getByText(/likely bosch washing machine.*market hint: uk\/eu/i)).toBeInTheDocument();
    expect(screen.getByText(/does not confirm these positions for a specific model/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Where to find the model number/i })).toHaveAttribute("href", expect.stringContaining("bosch-home.co.uk"));
    expect(screen.getByRole("link", { name: "Bosch brand hub" })).toHaveAttribute("href", "/diagnose/bosch");
    expect(screen.getByRole("link", { name: "Browse all matching codes" })).toHaveAttribute("href", "/error-codes?brand=bosch&appliance=washing-machine");
    expect(screen.getByRole("link", { name: "Prefill My Appliances" })).toHaveAttribute("href", "/my-appliances?brand=bosch&appliance=washing-machine&model=WGG244A0GB");
    expect(screen.getAllByRole("link", { name: /Washer not draining/i }).some((link) => link.getAttribute("href") === "/error-codes/bosch/e18")).toBe(true);
    expect(screen.getByRole("heading", { name: "Source-cited issue references" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Bosch washer manual" })).toHaveAttribute("href", "https://www.bosch-home.com/support");
    expect(screen.getByText(/not recall findings, do not establish how common an issue is/i)).toBeInTheDocument();
    expect(screen.getByText(/not confirmation that a code applies to your exact model/i)).toBeInTheDocument();
  });

  it("finds cited issue references beyond the five displayed code links", async () => {
    const user = userEvent.setup();
    const uncitedCodes: ModelFinderCode[] = Array.from({ length: 5 }, (_, index) => ({
      brand: "bosch",
      appliance: "washing-machine",
      code: `X${index}`,
      title: `Uncited entry ${index}`,
      href: `/error-codes/bosch/x${index}`,
      meaning: "Catalog entry without a source citation.",
    }));
    const citedCode = sampleCodes.find((entry) => entry.code === "E18");
    if (!citedCode) throw new Error("Expected a cited sample code");

    render(<ModelFinderTool codes={[...uncitedCodes, citedCode]} />);
    await user.selectOptions(screen.getByLabelText("Appliance type"), "washing-machine");
    await user.selectOptions(screen.getByLabelText("Brand"), "bosch");

    expect(screen.getByRole("link", { name: "Bosch washer manual" })).toHaveAttribute(
      "href",
      "https://www.bosch-home.com/support",
    );
  });

  it("shows explicit uncertainty when no manufacturer guide exists for a selected combination", async () => {
    const user = userEvent.setup();
    render(<ModelFinderTool codes={sampleCodes} />);
    await user.selectOptions(screen.getByLabelText("Appliance type"), "dishwasher");
    await user.selectOptions(screen.getByLabelText("Brand"), "smeg");

    expect(screen.getByText(/do not have manufacturer-specific location guidance/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Smeg brand hub" })).toHaveAttribute("href", "/diagnose/smeg");
    expect(screen.getAllByRole("link", { name: /Overflow protection/i }).some((link) => link.getAttribute("href") === "/error-codes/smeg/e01")).toBe(true);
  });

  it("does not silently save an appliance or claim an unsupported model match", async () => {
    const user = userEvent.setup();
    render(<ModelFinderTool codes={sampleCodes} />);
    await user.selectOptions(screen.getByLabelText("Appliance type"), "washing-machine");
    await user.selectOptions(screen.getByLabelText("Brand"), "bosch");
    await user.type(screen.getByLabelText("Model number"), "QZ9000");
    expect(screen.getByText(/No supported prefix rule matched this text/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Appliance type")).toHaveValue("washing-machine");
    expect(screen.getByLabelText("Brand")).toHaveValue("bosch");
    expect(screen.getByRole("link", { name: /Prefill My Appliances/i })).toHaveAttribute(
      "href",
      "/my-appliances?brand=bosch&appliance=washing-machine&model=QZ9000",
    );
    expect(screen.queryByText(/saved on this device/i)).not.toBeInTheDocument();
  });

  it("switches to the official UK recall portal and abstains without cited issue references", async () => {
    const user = userEvent.setup();
    render(
      <MarketProvider>
        <MarketChanger />
        <ModelFinderTool codes={sampleCodes} />
      </MarketProvider>,
    );
    expect(screen.getByRole("link", { name: /Open U\.S\. Consumer Product Safety Commission/i })).toHaveAttribute("href", "https://www.cpsc.gov/Recalls");
    await user.click(await screen.findByRole("button", { name: /Set market from US to UK/i }));
    expect(screen.getByRole("link", { name: /Open UK Office for Product Safety and Standards/i })).toHaveAttribute("href", "https://www.gov.uk/product-safety-alerts-reports-recalls");
    expect(screen.getByText(/FaultFlow does not query this registry or determine recall status/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Appliance type"), "small-appliances");
    await user.selectOptions(screen.getByLabelText("Brand"), "miele");
    expect(screen.getByText(/No source-cited issue reference is available for this brand and appliance selection/i)).toBeInTheDocument();
  });
});
