import { describe, expect, it } from "vitest";
import {
  findRepairBenchmark,
  REPAIR_FAULTS,
  REPAIR_QUESTIONS,
} from "@/data/repair-benchmarks";
import {
  buildFixOrReplaceHref,
  evaluateRepairQuote,
  formatQuote,
  parseQuoteAmount,
} from "@/lib/tools/quote-check";

describe("repair quote assessment", () => {
  const washerPumpUsd = findRepairBenchmark("washing-machine", "drain-pump", "USD");

  it("classifies zero and very low quotes without treating them as evidence of misconduct", () => {
    expect(washerPumpUsd).toBeDefined();
    expect(evaluateRepairQuote(0, washerPumpUsd!)?.verdict).toBe("fair");
    expect(evaluateRepairQuote(0, washerPumpUsd!)?.summary).toMatch(/well below.*confirm/i);
    expect(evaluateRepairQuote(100, washerPumpUsd!)?.verdict).toBe("fair");
  });

  it("treats both published range boundaries as fair", () => {
    expect(washerPumpUsd).toBeDefined();
    expect(evaluateRepairQuote(washerPumpUsd!.low, washerPumpUsd!)?.verdict).toBe("fair");
    expect(evaluateRepairQuote(washerPumpUsd!.high, washerPumpUsd!)?.verdict).toBe("fair");
  });

  it("uses a transparent 20% band for slightly-high versus red-flag prompts", () => {
    expect(washerPumpUsd).toBeDefined();
    expect(evaluateRepairQuote(450, washerPumpUsd!)?.verdict).toBe("slightly-high");
    expect(evaluateRepairQuote(washerPumpUsd!.high * 1.2, washerPumpUsd!)?.verdict).toBe("slightly-high");
    expect(evaluateRepairQuote(600, washerPumpUsd!)?.verdict).toBe("red-flag");
    expect(evaluateRepairQuote(600, washerPumpUsd!)?.summary).toMatch(/not proof of overcharging/i);
  });

  it("rejects blank, negative, and non-finite quote inputs", () => {
    expect(parseQuoteAmount("")).toBeUndefined();
    expect(parseQuoteAmount("   ")).toBeUndefined();
    expect(parseQuoteAmount("-1")).toBeUndefined();
    expect(parseQuoteAmount("nope")).toBeUndefined();
    expect(parseQuoteAmount("0")).toBe(0);
    expect(parseQuoteAmount("245.50")).toBe(245.5);
    expect(evaluateRepairQuote(Number.NaN, washerPumpUsd!)).toBeUndefined();
    expect(evaluateRepairQuote(-2, washerPumpUsd!)).toBeUndefined();
  });

  it("returns no benchmark rather than converting or inventing an unsupported price", () => {
    expect(findRepairBenchmark("microwave", "drain-pump", "EUR")).toBeUndefined();
    expect(findRepairBenchmark("dishwasher", "sensor-thermistor", "GBP")).toBeUndefined();
  });

  it("keeps the euro benchmark market-specific and the currency in formatting", () => {
    const euroPump = findRepairBenchmark("washing-machine", "drain-pump", "EUR");
    expect(euroPump?.market).toMatch(/Austria/);
    expect(euroPump?.scopeNote).toMatch(/not a euro-area-wide average/i);
    expect(euroPump?.scopeNote).toMatch(/AI-assisted/i);
    expect(formatQuote(200, "EUR")).toContain("€");
  });

  it("prefills the replacement calculator with the exact amount, including zero and EUR", () => {
    expect(buildFixOrReplaceHref(0, "EUR")).toBe("/fix-or-replace?repair=0&currency=EUR");
    expect(buildFixOrReplaceHref(245.5, "GBP")).toBe("/fix-or-replace?repair=245.5&currency=GBP");
  });

  it("provides exactly three questions for every fault category", () => {
    for (const fault of REPAIR_FAULTS) {
      const questions = REPAIR_QUESTIONS[fault.id];
      expect(questions).toHaveLength(3);
      expect(questions.every((question) => question.endsWith("?"))).toBe(true);
    }
  });
});
