import type { DiagnosticNode, DiagnosticTree, VerificationStatus } from "@/types/diagnostic";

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
