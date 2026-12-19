import type { DiagnosticNode, DiagnosticTree, VerificationStatus } from "@/types/diagnostic";
import type { SourceReference } from "@/types/diagnostic";

export interface SourceCoverage {
  checked: number;
  total: number;
}

/** Counts only records already marked verified; this is presentation metadata, not a new verification claim. */
export function getSourceCoverage(sources: readonly Pick<SourceReference, "verificationStatus">[]): SourceCoverage {
  return {
    checked: sources.filter((source) => source.verificationStatus === "verified").length,
    total: sources.length,
  };
}

export function getSourceCoverageLabel({ checked, total }: SourceCoverage): string {
  if (total === 0) return "No cited sources";
  if (checked === 0) return `Source checks needed · ${checked}/${total}`;
  if (checked === total) return `Source checks complete · ${checked}/${total}`;
  return `Partially source-checked · ${checked}/${total}`;
}

export const SOURCE_COVERAGE_EXPLANATION = "Counts include only cited records already marked checked; they do not indicate that every topic or model is covered.";

export function getSourceCoverageAccessibleLabel(coverage: SourceCoverage): string {
  return `${getSourceCoverageLabel(coverage)}. ${SOURCE_COVERAGE_EXPLANATION}`;
}

/**
 * Node-level provenance.
 *
 * A node's source status describes only whether its cited documents were
 * checked against primary documentation. It does not imply technician review
 * or model-specific approval. Anything citing an unchecked source — or citing
 * nothing — is `needs_review`.
 */
export function getNodeVerificationStatus(
  tree: DiagnosticTree,
  node: DiagnosticNode,
): VerificationStatus {
  if (node.type === "safety_gate") {
    return tree.sources.length > 0 && tree.sources.every((source) => source.verificationStatus === "verified")
      ? "verified"
      : "needs_review";
  }

  const referenced = node.sourceRefIds
    .map((refId) => tree.sources.find((source) => source.id === refId))
    .filter((source): source is NonNullable<typeof source> => source !== undefined);

  if (referenced.length === 0) return "needs_review";
  return referenced.every((source) => source.verificationStatus === "verified")
    ? "verified"
    : "needs_review";
}

export function getSourceById(tree: DiagnosticTree, sourceId: string) {
  return tree.sources.find((source) => source.id === sourceId);
}

/** Hide compatibility claims until at least one model entry has real verification. */
export function hasVerifiedModelCompatibility(tree: DiagnosticTree): boolean {
  return tree.compatibleModelPrefixes.some((model) => model.verificationStatus === "verified");
}
