"use client";

import { useEffect, useState } from "react";
import { BarChart3, Check, LoaderCircle, Send, X } from "lucide-react";
import { MIN_REPORTS_FOR_STATS } from "@/lib/diagnostics/stats";
import { useFlowyOptional } from "@/components/mascot/FlowyProvider";
import type { ConfidenceLevel, CurrencyCode, PublicVoteStats } from "@/types/diagnostic";

interface VoteFeedbackWidgetProps {
  treeId: string;
  nodeId: string;
}

const CONFIDENCE_LABELS: Record<Exclude<ConfidenceLevel, "insufficient_data">, string> = {
  low: "Low confidence",
  moderate: "Moderate confidence",
  high: "High confidence",
};

function isPublicVoteStats(value: unknown): value is PublicVoteStats {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<PublicVoteStats>;
  return typeof candidate.totalReports === "number" && typeof candidate.hasSufficientData === "boolean";
}

export function VoteFeedbackWidget({ treeId, nodeId }: VoteFeedbackWidgetProps) {
  const triggerCelebration = useFlowyOptional()?.triggerCelebration;
  const [stats, setStats] = useState<PublicVoteStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [cost, setCost] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadStats(): Promise<void> {
      try {
        const response = await fetch(
          `/api/votes?treeId=${encodeURIComponent(treeId)}&nodeId=${encodeURIComponent(nodeId)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok) throw new Error("stats request failed");
        const data: unknown = await response.json();
        if (!isPublicVoteStats(data)) throw new Error("stats payload invalid");
        setStats(data);
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadStats();
    return () => controller.abort();
  }, [treeId, nodeId]);

  async function submitVote(fixed: boolean): Promise<void> {
    setError("");
    const trimmedCost = cost.trim();
    const numericCost = trimmedCost === "" ? undefined : Number(trimmedCost);
    if (numericCost !== undefined && (!Number.isFinite(numericCost) || numericCost < 0 || numericCost > 100000)) {
      setError("Enter a repair cost between 0 and 100,000, or leave it blank.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/votes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          treeId,
          nodeId,
          fixed,
          actualCost: numericCost,
          currency: numericCost === undefined ? undefined : currency,
          honeypot,
        }),
      });
      const data: unknown = await response.json();
      if (response.status === 409) {
        setError("You have already shared feedback for this resolution.");
        return;
      }
      if (!response.ok || !isPublicVoteStats(data)) {
        setError("Your vote could not be saved. Please try again later.");
        return;
      }
      setStats(data);
      setSubmitted(true);
      if (fixed) triggerCelebration?.();
    } catch {
      setError("Your vote could not be saved. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby={`${nodeId}-feedback-title`} className="mt-5 rounded-lg border border-line bg-canvas p-4">
      <div className="flex items-center gap-2">
        <BarChart3 aria-hidden="true" className="h-5 w-5 text-primary-600" />
        <h3 id={`${nodeId}-feedback-title`} className="font-semibold text-ink">Community-Reported Results</h3>
      </div>
      <p className="mt-1 text-xs leading-5 text-ink-soft">Real owner reports, separate from the technical estimates above.</p>

      <div className="mt-3 rounded-md bg-canvas-muted p-3 text-sm leading-6" aria-live="polite">
        {loading && <span className="inline-flex items-center gap-2 text-ink-soft"><LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />Loading community reports…</span>}
        {!loading && loadError && <span className="text-ink-soft">Community reports are temporarily unavailable. You can still share your result.</span>}
        {!loading && stats && !stats.hasSufficientData && (
          <span className="text-ink-soft">
            {stats.totalReports === 0
              ? "No community reports yet — be the first to share if this worked."
              : `${stats.totalReports} community report${stats.totalReports === 1 ? "" : "s"} so far.`}{" "}
            Percentages unlock at {MIN_REPORTS_FOR_STATS} valid, deduplicated community reports.
          </span>
        )}
        {!loading && stats?.hasSufficientData && (
          <span className="text-ink">
            <strong>{stats.fixRatePercent}% reported fixed</strong> · {stats.totalReports} deduplicated community reports · {CONFIDENCE_LABELS[stats.confidenceLevel as Exclude<ConfidenceLevel, "insufficient_data">]}.
          </span>
        )}
        {!loading && stats?.needsEditorialReview && <span className="mt-2 block text-safety-900">This resolution is under editorial review.</span>}
      </div>

      {!submitted ? (
        <form className="mt-4" onSubmit={(event) => event.preventDefault()}>
          <p className="font-medium text-ink">Did this fix it?</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={submitting} onClick={() => void submitVote(true)} className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-md bg-diy-action px-4 py-3 font-semibold text-white hover:bg-diy-action-hover disabled:opacity-60">
              <Check aria-hidden="true" className="h-5 w-5" />Yes, fixed it
            </button>
            <button type="button" disabled={submitting} onClick={() => void submitVote(false)} className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-md border border-pro-300 bg-canvas px-4 py-3 font-semibold text-pro-800 hover:bg-pro-50 disabled:opacity-60">
              <X aria-hidden="true" className="h-5 w-5" />No, still broken
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="text-sm text-ink-soft">Actual repair cost (optional)
              <input type="number" min="0" max="100000" step="0.01" inputMode="decimal" value={cost} onChange={(event) => setCost(event.target.value)} className="mt-1 block min-h-[48px] w-40 rounded-md border border-line bg-canvas px-3 text-ink" placeholder="0.00" />
            </label>
            <label className="text-sm text-ink-soft">Currency
              <select value={currency} onChange={(event) => setCurrency(event.target.value as CurrencyCode)} className="mt-1 block min-h-[48px] rounded-md border border-line bg-canvas px-3 text-ink">
                <option value="USD">USD</option><option value="GBP">GBP</option>
              </select>
            </label>
          </div>
          <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
            <label>Leave this field empty<input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} /></label>
          </div>
          {submitting && <p role="status" className="mt-3 inline-flex items-center gap-2 text-sm text-ink-soft"><Send aria-hidden="true" className="h-4 w-4" />Saving your report…</p>}
        </form>
      ) : (
        <p role="status" className="mt-4 rounded-md bg-diy-100 p-3 text-sm font-medium text-diy-900">Thank you — your real report helps the next owner.</p>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-pro-800">{error}</p>}
    </section>
  );
}
