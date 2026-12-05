import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import ModelFinderPage, { metadata } from "@/app/tools/model-finder/page";
import { ModelFinderTool, type ModelFinderCode } from "@/components/tools/ModelFinderTool";

const sampleCodes: readonly ModelFinderCode[] = [
  { brand: "bosch", appliance: "washing-machine", code: "E18", title: "Washer not draining", href: "/error-codes/bosch/e18" },
  { brand: "bosch", appliance: "washing-machine", code: "E23", title: "Water protection warning", href: "/error-codes/bosch/e23" },
  { brand: "smeg", appliance: "dishwasher", code: "E01", title: "Overflow protection", href: "/error-codes/smeg/e01" },
];

describe("Model Finder route", () => {
  it("provides a canonical route and renders the interactive tool", () => {
    expect(metadata.alternates).toMatchObject({ canonical: "/tools/model-finder" });
    render(<ModelFinderPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Where is my appliance model number?" })).toBeInTheDocument();
    expect(screen.getByLabelText("Appliance type")).toBeInTheDocument();
    expect(screen.getByLabelText("Brand")).toBeInTheDocument();
    expect(screen.getByLabelText("Model number")).toBeInTheDocument();
  });
});

describe("ModelFinderTool", () => {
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
    expect(screen.getByRole("link", { name: /Washer not draining/i })).toHaveAttribute("href", "/error-codes/bosch/e18");
    expect(screen.getByText(/not confirmation that a code applies to your exact model/i)).toBeInTheDocument();
  });

  it("shows explicit uncertainty when no manufacturer guide exists for a selected combination", async () => {
    const user = userEvent.setup();
    render(<ModelFinderTool codes={sampleCodes} />);
    await user.selectOptions(screen.getByLabelText("Appliance type"), "dishwasher");
    await user.selectOptions(screen.getByLabelText("Brand"), "smeg");

    expect(screen.getByText(/do not have manufacturer-specific location guidance/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Smeg brand hub" })).toHaveAttribute("href", "/diagnose/smeg");
    expect(screen.getByRole("link", { name: /Overflow protection/i })).toHaveAttribute("href", "/error-codes/smeg/e01");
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
});
