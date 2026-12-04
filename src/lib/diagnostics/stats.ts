import type { ConfidenceLevel, PublicVoteStats } from "@/types/diagnostic";

export const MIN_REPORTS_FOR_STATS = 15;

export interface VoteAggregateLike {
  totalReports: number;
  fixedCount: number;
  notFixedCount: number;
  needsEditorialReview?: boolean;
}

export const EMPTY_VOTE_AGGREGATE: VoteAggregateLike = {
  totalReports: 0,
  fixedCount: 0,
  notFixedCount: 0,
  needsEditorialReview: false,
};

export function getConfidenceLevel(totalReports: number): ConfidenceLevel {
  if (totalReports < MIN_REPORTS_FOR_STATS) return "insufficient_data";
  if (totalReports < 30) return "low";
  if (totalReports < 100) return "moderate";
  return "high";
}

export function hasHighFailureRate(aggregate: VoteAggregateLike): boolean {
  return (
    aggregate.totalReports >= MIN_REPORTS_FOR_STATS &&
    aggregate.notFixedCount / aggregate.totalReports > 0.5
  );
}

/**
 * Public statistics deliberately hide percentages below the minimum sample.
 * The exact report count remains visible so the UI can explain the threshold.
 */
export function toPublicVoteStats(
  treeId: string,
  nodeId: string,
  aggregate: VoteAggregateLike = EMPTY_VOTE_AGGREGATE,
): PublicVoteStats {
  const totalReports = Math.max(0, aggregate.totalReports);
  const hasSufficientData = totalReports >= MIN_REPORTS_FOR_STATS;
  return {
    treeId,
    nodeId,
    totalReports,
    minReportsRequired: MIN_REPORTS_FOR_STATS,
    hasSufficientData,
    fixRatePercent: hasSufficientData
      ? Math.round((aggregate.fixedCount / totalReports) * 100)
      : null,
    confidenceLevel: getConfidenceLevel(totalReports),
    needsEditorialReview: Boolean(aggregate.needsEditorialReview) || hasHighFailureRate(aggregate),
  };
}
