import type { DiagnosticNode, DiagnosticTree, VerificationStatus } from "@/types/diagnostic";

/**
 * Node-level provenance.
 *
 * A node is only as trustworthy as the sources it cites: a node counts as
 * `verified` when every source it references has itself been verified
 * against primary documentation. Anything citing an unverified source — or
 * citing nothing — is `needs_review`, and the UI must badge it as pending
 * technical review rather than present it as confirmed fact.
 */
export function getNodeVerificationStatus(
  tree: DiagnosticTree,
  node: DiagnosticNode,
): VerificationStatus {
  if (node.type === "safety_gate") return tree.verificationStatus;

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
