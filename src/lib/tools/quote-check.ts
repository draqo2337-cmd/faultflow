import type { CatalogAppliance } from "@/types/catalog";
import {
  findRepairBenchmark,
  formatRepairMoney,
  type RepairBenchmark,
  type RepairCurrency,
  type RepairFaultCategory,
} from "@/data/repair-benchmarks";

export type QuoteVerdict = "fair" | "slightly-high" | "red-flag";

export interface QuoteEvaluation {
  verdict: QuoteVerdict;
  title: string;
  summary: string;
  benchmark: RepairBenchmark;
  quote: number;
}

const SLIGHTLY_HIGH_LIMIT = 1.2;

export function parseQuoteAmount(raw: string): number | undefined {
  if (!raw.trim()) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

export function evaluateRepairQuote(
  quote: number,
  benchmark: RepairBenchmark,
): QuoteEvaluation | undefined {
  if (!Number.isFinite(quote) || quote < 0) return undefined;

  if (quote <= benchmark.high) {
    const unusuallyLow = quote < benchmark.low * 0.5;
    return {
      verdict: "fair",
      title: "Fair Price",
      summary: unusuallyLow
        ? "This is well below the published guide. It may be a good price, but confirm that parts, labor, diagnosis, call-out, and tax are included."
        : quote < benchmark.low
          ? "This is below the published guide range. Check that the quote covers the same repair scope and includes any visit or diagnosis fee."
          : "This falls within the published guide range. Confirm the quote covers the same repair scope and ask what is included.",
      benchmark,
      quote,
    };
  }

  if (quote <= benchmark.high * SLIGHTLY_HIGH_LIMIT) {
    return {
      verdict: "slightly-high",
      title: "Slightly High",
      summary: `This is above the published range by up to 20%. Ask for an itemized breakdown and compare what is included before deciding.`,
      benchmark,
      quote,
    };
  }

  return {
    verdict: "red-flag",
    title: "Red Flag — Get a 2nd Opinion",
    summary:
      "This is more than 20% above the top of the published guide. It is a reason to ask for a written breakdown and consider another quote, not proof of overcharging.",
    benchmark,
    quote,
  };
}

export function getRepairQuoteAssessment(
  appliance: CatalogAppliance,
  fault: RepairFaultCategory,
  currency: RepairCurrency,
  quote: number,
): QuoteEvaluation | undefined {
  const benchmark = findRepairBenchmark(appliance, fault, currency);
  return benchmark ? evaluateRepairQuote(quote, benchmark) : undefined;
}

export function buildFixOrReplaceHref(quote: number, currency: RepairCurrency): string {
  const params = new URLSearchParams({
    repair: String(quote),
    currency,
  });
  return `/fix-or-replace?${params.toString()}`;
}

export function formatQuote(value: number, currency: RepairCurrency): string {
  return formatRepairMoney(value, currency);
}
