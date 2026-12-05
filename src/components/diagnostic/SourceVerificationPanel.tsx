import { ExternalLink, FileCheck, ShieldAlert } from "lucide-react";
import { getNodeVerificationStatus } from "@/lib/diagnostics/provenance";
import type { DiagnosticNode, DiagnosticTree, VerificationStatus } from "@/types/diagnostic";

interface SourceVerificationPanelProps {
  tree: DiagnosticTree;
  node?: DiagnosticNode;
}

function VerificationBadge({ status }: { status: VerificationStatus }) {
  const verified = status === "verified";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        verified ? "bg-diy-100 text-diy-800" : "bg-safety-100 text-safety-900"
      }`}
    >
      {verified ? (
        <FileCheck aria-hidden="true" className="h-3.5 w-3.5" />
      ) : (
        <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" />
      )}
      {verified ? "Verified sources" : "Pending technical review"}
    </span>
  );
}

/**
 * Visible provenance, not an implied claim that the whole tree is verified.
 * Node badges are derived from the verification status of every cited source.
 */
export function SourceVerificationPanel({ tree, node }: SourceVerificationPanelProps) {
  const status = node ? getNodeVerificationStatus(tree, node) : tree.verificationStatus;
  const citedSources = node && node.type !== "safety_gate"
    ? tree.sources.filter((source) => node.sourceRefIds.includes(source.id))
    : tree.sources;

  return (
    <section
      aria-label="Technical source verification"
      className="rounded-lg border border-line bg-canvas-muted p-4 text-sm"
    >
      <div className="flex flex-wrap items-center gap-2">
        <VerificationBadge status={status} />
        {tree.humanReview ? (
          <span className="text-ink-soft">Technician review: {tree.humanReview.reviewerName} · {tree.humanReview.reviewedAt}</span>
        ) : (
          <span className="text-ink-soft">Last checked against public docs: {tree.lastCheckedAt}</span>
        )}
      </div>
      <p className="mt-2 leading-6 text-ink-soft">
        Public-document checks do not replace a technician&rsquo;s review against your exact model. Items awaiting that review are not confirmed model-specific guidance.
      </p>
      <details className="mt-3">
        <summary className="cursor-pointer font-semibold text-primary-700">
          Technical sources ({citedSources.length})
        </summary>
        <ul className="mt-3 space-y-3">
          {citedSources.map((source) => (
            <li key={source.id} className="rounded-md border border-line bg-canvas p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-ink">{source.title}</p>
                  <p className="mt-1 text-ink-soft">{source.publisher} · {source.documentRef}</p>
                </div>
                <VerificationBadge status={source.verificationStatus} />
              </div>
              {source.url && (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 break-all text-primary-700 underline underline-offset-2"
                >
                  Open source <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                </a>
              )}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
