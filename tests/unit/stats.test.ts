import { describe, expect, it } from "vitest";
import {
  EMPTY_VOTE_AGGREGATE,
  getConfidenceLevel,
  hasHighFailureRate,
  MIN_REPORTS_FOR_STATS,
  toPublicVoteStats,
} from "@/lib/diagnostics/stats";

describe("vote statistics thresholds", () => {
  it("keeps the minimum report requirement at 15", () => {
    expect(MIN_REPORTS_FOR_STATS).toBe(15);
  });

  it("hides percentages below the threshold", () => {
    for (const total of [0, 1, 14]) {
      const stats = toPublicVoteStats("tree", "node", { totalReports: total, fixedCount: total, notFixedCount: 0 });
      expect(stats.fixRatePercent).toBeNull();
      expect(stats.hasSufficientData).toBe(false);
      expect(stats.confidenceLevel).toBe("insufficient_data");
      expect(stats.totalReports).toBe(total);
    }
  });

  it("computes the fix rate and confidence bands at the boundaries", () => {
    expect(getConfidenceLevel(15)).toBe("low");
    expect(getConfidenceLevel(29)).toBe("low");
    expect(getConfidenceLevel(30)).toBe("moderate");
    expect(getConfidenceLevel(99)).toBe("moderate");
    expect(getConfidenceLevel(100)).toBe("high");

    const stats = toPublicVoteStats("tree", "node", { totalReports: 15, fixedCount: 11, notFixedCount: 4 });
    expect(stats.fixRatePercent).toBe(73);
    expect(stats.hasSufficientData).toBe(true);
    expect(stats.confidenceLevel).toBe("low");
  });

  it("flags editorial review on high failure rates only at sufficient samples", () => {
    expect(hasHighFailureRate({ totalReports: 14, fixedCount: 0, notFixedCount: 14 })).toBe(false);
    expect(hasHighFailureRate({ totalReports: 15, fixedCount: 7, notFixedCount: 8 })).toBe(true);
    expect(hasHighFailureRate({ totalReports: 15, fixedCount: 8, notFixedCount: 7 })).toBe(false);
  });

  it("defaults to an empty, zero-report aggregate", () => {
    const stats = toPublicVoteStats("tree", "node", EMPTY_VOTE_AGGREGATE);
    expect(stats).toMatchObject({
      totalReports: 0,
      minReportsRequired: 15,
      hasSufficientData: false,
      fixRatePercent: null,
      confidenceLevel: "insufficient_data",
      needsEditorialReview: false,
    });
  });
});
