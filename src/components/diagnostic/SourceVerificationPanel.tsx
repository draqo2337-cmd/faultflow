import { ExternalLink, FileCheck, ShieldAlert } from "lucide-react";
import { getNodeVerificationStatus } from "@/lib/diagnostics/provenance";
import type { DiagnosticNode, DiagnosticTree, VerificationStatus } from "@/types/diagnostic";

interface SourceVerificationPanelProps {
  tree: DiagnosticTree;
  node?: DiagnosticNode;
}

function VerificationBadge({ status, fieldVerified = false }: { status: VerificationStatus; fieldVerified?: boolean }) {
  const sourced = status === "verified";
  const label = fieldVerified ? "Field-Verified" : sourced ? "Manufacturer-Sourced" : "Source check needed";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        sourced || fieldVerified ? "bg-diy-100 text-diy-800" : "bg-safety-100 text-safety-900"
      }`}
    >
      {sourced || fieldVerified ? (
        <FileCheck aria-hidden="true" className="h-3.5 w-3.5" />
      ) : (
        <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" />
      )}
      {label}
    </span>
  );
}

/**
 * Visible provenance, not an implied claim that every model is covered.
 * Node badges are derived from the verification status of every cited source.
 */
export function SourceVerificationPanel({ tree, node }: SourceVerificationPanelProps) {
  const citedSources = node && node.type !== "safety_gate"
    ? tree.sources.filter((source) => node.sourceRefIds.includes(source.id))
    : tree.sources;
  const status = node
    ? getNodeVerificationStatus(tree, node)
    : citedSources.length > 0 && citedSources.every((source) => source.verificationStatus === "verified")
      ? "verified"
      : "needs_review";

  return (
    <section
      aria-label="Sources and review status"
      className="rounded-lg border border-line bg-canvas-muted p-4 text-sm"
    >
      <div className="flex flex-wrap items-center gap-2">
        <VerificationBadge status={status} fieldVerified={Boolean(tree.humanReview)} />
        {tree.humanReview ? (
          <span className="text-ink-soft">Technician review: {tree.humanReview.reviewerName} · {tree.humanReview.reviewedAt}</span>
        ) : (
          <span className="text-ink-soft">Source notes last checked: {tree.lastCheckedAt}</span>
        )}
      </div>
      <p className="mt-2 leading-6 text-ink-soft">
        Manufacturer documents support only the topics they cover. Unless the Field-Verified badge and a named review record are shown, no technician sign-off is claimed for this tree.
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
