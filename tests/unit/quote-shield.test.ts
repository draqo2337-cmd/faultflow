import { describe, expect, it } from "vitest";
import {
  analyzeQuoteLineItems,
  buildNegotiationScript,
  filterQuoteCodeOptions,
  findQuoteCodeOption,
  normalizeQuoteCodeSearchText,
} from "@/lib/tools/quote-shield";
import { buildQuoteCodeOptions } from "@/lib/tools/quote-code-picker";

describe("quote shield code options", () => {
  const options = buildQuoteCodeOptions();

  it("includes catalog drainage entries and tree-only LG dryer Flow Sense codes without duplicates", () => {
    const boschE18 = options.find((option) => option.brand === "bosch" && option.appliance === "washing-machine" && option.code === "E18");
    const samsung5E = options.find((option) => option.brand === "samsung" && option.appliance === "washing-machine" && option.code === "5E");
    expect(boschE18?.meaning).toMatch(/drainage hose/i);
    expect(samsung5E?.meaning).toMatch(/not draining/i);

    for (const code of ["d80", "d90", "d95"]) {
      const lgOption = options.find((option) => option.brand === "lg" && option.appliance === "dryer" && option.code === code);
      expect(lgOption?.title).toMatch(/Flow Sense/i);
      expect(lgOption?.meaning).toMatch(/airflow restriction/i);
    }

    const keys = options.map((option) => `${option.brand}|${option.appliance}|${option.code.toLowerCase().replace(/[^a-z0-9]/g, "")}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("keeps citations https-only and routes local, source-record-derived paths", () => {
    const boschE18 = findQuoteCodeOption(options, "bosch-washing-machine-e18");
    const lgD80 = options.find((option) => option.brand === "lg" && option.appliance === "dryer" && option.code === "d80");

    expect(boschE18?.href).toBe("/error-codes/bosch/e18");
    expect(lgD80?.href).toBe("/diagnose/lg/dryer/flowsense-d80-d90-d95");
    for (const option of [boschE18, lgD80]) {
      expect(option?.sources.length).toBeGreaterThan(0);
      expect(option?.sources.every((source) => source.title.length > 0 && source.publisher.length > 0 && source.url.startsWith("https://"))).toBe(true);
      expect(option?.href).toMatch(/^\/(?:error-codes|diagnose)\//);
    }
  });

  it("normalizes searchable labels and deterministically filters and resolves options", () => {
    expect(normalizeQuoteCodeSearchText("LG D-90 / Flow Sense")).toBe("lg d90 flow sense");
    const matches = filterQuoteCodeOptions(options, "LG dryer d90");
    expect(matches.some((option) => option.brand === "lg" && option.code === "d90")).toBe(true);
    expect(findQuoteCodeOption(options, "bosch-washing-machine-e18")?.brand).toBe("bosch");
  });
});

describe("quote line-item analysis", () => {
  const options = buildQuoteCodeOptions();
  const boschE18 = options.find((option) => option.brand === "bosch" && option.appliance === "washing-machine" && option.code === "E18");
  const samsung5E = options.find((option) => option.brand === "samsung" && option.appliance === "washing-machine" && option.code === "5E");
  const lgD80 = options.find((option) => option.brand === "lg" && option.appliance === "dryer" && option.code === "d80");

  it("flags a control board line item for source-described drainage codes without alleging a failure", () => {
    const result = analyzeQuoteLineItems(boschE18, [{ description: "Main control board replacement" }]);
    expect(result.flags).toHaveLength(1);
    expect(result.flags[0].message).toMatch(/not supported by the cited code guide alone/i);
    expect(result.flags[0].message).toMatch(/model-specific test or work explanation/i);
    expect(result.flags[0].message).toMatch(/qualified technician/i);
    expect(analyzeQuoteLineItems(samsung5E, [{ description: "Control board replacement" }]).flags).toHaveLength(1);
  });

  it("flags a heating element only for the cited LG dryer airflow code", () => {
    const result = analyzeQuoteLineItems(lgD80, [{ description: "Heating element replacement" }]);
    expect(result.flags).toHaveLength(1);
    expect(result.flags[0].message).toMatch(/airflow condition/i);
    expect(result.flags[0].message).toMatch(/model-specific/i);
  });

  it("abstains for unknown options and items outside the two narrow patterns", () => {
    expect(analyzeQuoteLineItems(undefined, [{ description: "Control board replacement" }])).toEqual({
      flags: [],
      message: expect.stringMatching(/no cited code guide.*no line-item mismatch/i),
    });
    expect(analyzeQuoteLineItems(boschE18, [{ description: "Thermostat replacement" }]).flags).toEqual([]);
    expect(analyzeQuoteLineItems(lgD80, [{ description: "Control board replacement" }]).flags).toEqual([]);
  });

  it("does not falsely flag a drain pump line item for a drain code", () => {
    const result = analyzeQuoteLineItems(boschE18, [{ description: "Drain pump replacement" }]);
    expect(result.flags).toEqual([]);
    expect(result.message).toMatch(/does not verify the diagnosis or the estimate/i);
  });
});

describe("negotiation script", () => {
  it("lists the supplied amounts and requests model-specific explanation without accusations or savings claims", () => {
    const option = buildQuoteCodeOptions().find((entry) => entry.brand === "bosch" && entry.code === "E18");
    const script = buildNegotiationScript(option, [
      { description: "Control board", amount: 275 },
      { description: "Labor", amount: 90 },
    ], "USD", 365);

    expect(script).toContain("USD 275.00");
    expect(script).toContain("USD 90.00");
    expect(script).toContain("USD 365.00");
    expect(script).toMatch(/exact model.*model-specific inspection, test, or work/i);
    expect(script).toMatch(/parts, labor, and any warranty/i);
    expect(script).toMatch(/internal or electrical tests.*qualified technician/i);
    expect(script).not.toMatch(/scam|rip-?off|guaranteed|save \$/i);
    expect(script).not.toMatch(/proves? (?:the )?(?:control board|part)|failed part/i);
  });
});
