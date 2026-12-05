import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock3, Copy, RotateCcw, ShieldAlert, Wrench } from "lucide-react";
import type {
  CostEstimateRange,
  CurrencyCode,
  DiagnosticTree,
  ResolutionDiyNode,
  ResolutionProNode,
} from "@/types/diagnostic";
import { SourceVerificationPanel } from "./SourceVerificationPanel";
import { VoteFeedbackWidget } from "./VoteFeedbackWidget";
import { DiagnosticDiagram } from "./diagrams/DiagnosticDiagram";
import { buildTechnicianBrief, type TechnicianBriefAnswer, type TechnicianBriefSafetyCheck } from "@/lib/diagnostics/technician-brief";
import { buildProHandoffLinks } from "@/lib/diagnostics/pro-handoff";
import { getMarketSafetyGuidance } from "@/lib/market/market";
import { useMarket } from "@/lib/market/market-context";

interface ResolutionCardProps {
  node: ResolutionDiyNode | ResolutionProNode;
  tree: DiagnosticTree;
  onRestart: () => void;
  answers: readonly TechnicianBriefAnswer[];
  safetyChecks: readonly TechnicianBriefSafetyCheck[];
  isFinalStep?: boolean;
}

const BOOKING_QUESTIONS = [
  "What is the diagnostic or call-out fee, and is it waived if I proceed with the repair?",
  "Are you proposing an OEM or aftermarket part, and what parts-and-labour warranty applies?",
  "Is the quote flat-rate or hourly, and does it include parts, labour, travel, tax/VAT, diagnosis and any return visit?",
] as const;

function formatCostRange(range: CostEstimateRange, currency: CurrencyCode): string {
  const formatted = new Intl.NumberFormat(currency === "USD" ? "en-US" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });
  return `${formatted.format(range.min)}–${formatted.format(range.max)}`;
}

function CostTable({ node }: { node: ResolutionDiyNode | ResolutionProNode }) {
  return (
    <section aria-labelledby={`${node.id}-cost-title`} className="mt-6 rounded-lg border border-line p-4">
      <h3 id={`${node.id}-cost-title`} className="font-semibold text-ink">
        Technical Estimates <span className="font-normal text-ink-soft">(not guaranteed quotes)</span>
      </h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[320px] border-collapse text-left text-sm">
          <caption className="sr-only">Estimated repair costs in US dollars and pounds sterling</caption>
          <thead>
            <tr className="border-b border-line text-ink-soft">
              <th scope="col" className="py-2 pr-4 font-medium">Repair route</th>
              <th scope="col" className="px-4 py-2 font-medium">USD</th>
              <th scope="col" className="py-2 pl-4 font-medium">GBP</th>
            </tr>
          </thead>
          <tbody>
            {node.type === "resolution_diy" && (
              <tr className="border-b border-line">
                <th scope="row" className="py-2 pr-4 font-medium text-ink">DIY parts / supplies</th>
                <td className="px-4 py-2">{formatCostRange(node.estimatedDiyCost.USD, "USD")}</td>
                <td className="py-2 pl-4">{formatCostRange(node.estimatedDiyCost.GBP, "GBP")}</td>
              </tr>
            )}
            <tr>
              <th scope="row" className="py-2 pr-4 font-medium text-ink">Professional repair</th>
              <td className="px-4 py-2">{formatCostRange(node.estimatedProCost.USD, "USD")}</td>
              <td className="py-2 pl-4">{formatCostRange(node.estimatedProCost.GBP, "GBP")}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-5 text-ink-soft">
        These are planning estimates in USD and GBP, not live local prices or converted amounts. No EUR estimate is shown. Confirm the exact model, part, labour, and call-out charges locally.
      </p>
    </section>
  );
}

interface TechnicianBriefSectionProps {
  nodeId: string;
  technicianBrief: string;
  copyStatus: string;
  manualCopy: boolean;
  onCopy: () => void;
}

function TechnicianBriefSection({ nodeId, technicianBrief, copyStatus, manualCopy, onCopy }: TechnicianBriefSectionProps) {
  return (
    <section aria-labelledby={`${nodeId}-technician-brief-title`} className="mt-5 rounded-lg border border-line bg-canvas p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 id={`${nodeId}-technician-brief-title`} className="font-semibold text-ink">Take this result to a technician</h4>
        <button type="button" onClick={onCopy} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
          <Copy aria-hidden="true" className="h-4 w-4" /> Copy Technician Brief
        </button>
      </div>
      <p className="mt-2 text-sm leading-6 text-ink-soft">Copies the brand, diagnostic code or symptom, model-number reminder, suspected outcome, your selected answers, and safety checks recorded on this path. It is a handoff summary, not a repair authorization.</p>
      {copyStatus && <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-ink-soft">{copyStatus}</p>}
      {manualCopy && (
        <label className="mt-3 block text-sm font-medium text-ink">Technician brief — select and copy
          <textarea readOnly value={technicianBrief} rows={12} onFocus={(event) => event.currentTarget.select()} className="mt-1 block w-full rounded-md border border-line bg-canvas-muted p-3 font-mono text-xs leading-5 text-ink" />
        </label>
      )}
    </section>
  );
}

export function ResolutionCard({ node, tree, onRestart, answers, safetyChecks, isFinalStep = true }: ResolutionCardProps) {
  const { market } = useMarket();
  const [copyStatus, setCopyStatus] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const isPro = node.type === "resolution_pro";
  const confirmed = node.certaintyLevel === "confirmed_fault";
  const technicianBrief = useMemo(
    () => buildTechnicianBrief(tree, node, answers, safetyChecks),
    [tree, node, answers, safetyChecks],
  );
  const handoffLinks = buildProHandoffLinks(tree, market);

  async function copyTechnicianBrief(): Promise<void> {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(technicianBrief);
      setManualCopy(false);
      setCopyStatus("Technician brief copied to your clipboard.");
    } catch {
      let copied = false;
      let textarea: HTMLTextAreaElement | undefined;
      try {
        textarea = document.createElement("textarea");
        textarea.value = technicianBrief;
        textarea.setAttribute("readonly", "true");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand?.("copy") ?? false;
      } catch {
        copied = false;
      } finally {
        textarea?.remove();
      }
      setManualCopy(!copied);
      setCopyStatus(copied
        ? "Technician brief copied to your clipboard."
        : "Automatic copying is unavailable. Select the brief below and copy it manually.");
    }
  }

  const technicianBriefSection = (
    <TechnicianBriefSection
      nodeId={node.id}
      technicianBrief={technicianBrief}
      copyStatus={copyStatus}
      manualCopy={manualCopy}
      onCopy={copyTechnicianBrief}
    />
  );

  return (
    <article
      aria-labelledby={`${node.id}-title`}
      className={`rounded-lg border-2 p-5 sm:p-6 ${isPro ? "border-pro-600 bg-pro-50" : "border-diy-600 bg-diy-50"}`}
    >
      <div className="flex items-start gap-3">
        {isPro ? (
          <ShieldAlert aria-hidden="true" className="mt-1 h-7 w-7 shrink-0 text-pro-700" />
        ) : (
          <CheckCircle2 aria-hidden="true" className="mt-1 h-7 w-7 shrink-0 text-diy-700" />
        )}
        <div>
          <p className={`text-xs font-bold uppercase tracking-wide ${isPro ? "text-pro-800" : "text-diy-800"}`}>
            {isPro ? "Licensed Pro Required" : "DIY resolution"}
          </p>
          <h2 id={`${node.id}-title`} tabIndex={-1} className="mt-1 scroll-mt-24 text-2xl font-semibold text-ink">
            {node.title}
          </h2>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span
          title={confirmed ? "A definitive observation supports this fault." : "Further inspection or technician testing may be needed."}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${confirmed ? "bg-diy-100 text-diy-900" : "bg-safety-100 text-safety-900"}`}
        >
          {confirmed ? "Confirmed Fault" : "Possible Cause"}
        </span>
        <span className="rounded-full bg-canvas px-3 py-1 text-xs text-ink-soft">
          {confirmed ? "Supported by a definitive observation/check" : "Further inspection or testing may be needed"}
        </span>
      </div>

      <p className="mt-4 leading-7 text-ink">{node.summary}</p>
      {node.diagramId && <DiagnosticDiagram id={node.diagramId} />}

      {isPro ? (
        <section aria-labelledby={`${node.id}-handoff-title`} className="mt-5 rounded-lg border border-pro-300 bg-canvas p-4 sm:p-5">
          <h3 id={`${node.id}-handoff-title`} className="text-lg font-semibold text-ink">Pro Handoff</h3>
          <div role="alert" className="mt-4 flex items-start gap-3 rounded-md border border-pro-300 bg-pro-50 p-4">
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-pro-700" />
              <div>
                <h4 className="font-semibold text-pro-900">Why a Pro is Needed</h4>
                <span aria-hidden="true" className="sr-only">Why DIY stops here</span>
                <p className="mt-1 leading-6 text-ink">{node.hazardReason}</p>
            </div>
          </div>
          <section aria-labelledby={`${node.id}-technician-title`} className="mt-5">
            <h4 id={`${node.id}-technician-title`} className="font-semibold text-ink">What to tell the technician</h4>
            <ul className="mt-2 list-disc space-y-2 pl-5 leading-6 text-ink-soft">
              {node.whatToTellTechnician.map((item, index) => <li key={`${node.id}-brief-${index}`}>{item}</li>)}
            </ul>
          </section>
          <section aria-labelledby={`${node.id}-booking-questions-title`} className="mt-5 rounded-md border border-line bg-canvas-muted p-4">
            <h4 id={`${node.id}-booking-questions-title`} className="font-semibold text-ink">3 Questions to Ask Before Booking</h4>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-6 text-ink-soft">
              {BOOKING_QUESTIONS.map((question) => <li key={question}>{question}</li>)}
            </ol>
          </section>
          <section aria-labelledby={`${node.id}-next-steps-title`} className="mt-5">
            <h4 id={`${node.id}-next-steps-title`} className="font-semibold text-ink">Compare your options before approving work</h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Link href={handoffLinks.quoteCheck} className="flex min-h-14 items-center justify-between gap-2 rounded-md border border-line bg-canvas px-3 py-3 text-sm font-semibold text-primary-700 hover:border-primary-500 hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
                Check Fair Price <span aria-hidden="true">→</span>
              </Link>
              <Link href={handoffLinks.warrantyRights} className="flex min-h-14 items-center justify-between gap-2 rounded-md border border-line bg-canvas px-3 py-3 text-sm font-semibold text-primary-700 hover:border-primary-500 hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
                Check Legal Warranty Rights <span aria-hidden="true">→</span>
              </Link>
              <Link href={handoffLinks.fixOrReplace} className="flex min-h-14 items-center justify-between gap-2 rounded-md border border-line bg-canvas px-3 py-3 text-sm font-semibold text-primary-700 hover:border-primary-500 hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
                Fix vs. Replace <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="mt-2 text-xs leading-5 text-ink-soft">These links carry the verified brand, appliance and diagnostic context, plus the selected market as a region or currency for the destination tool. They do not assume a failed part, repair price, purchase date, or warranty outcome, so confirm all details before relying on an estimate.</p>
          </section>
          {technicianBriefSection}
        </section>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="h-4 w-4" />About {node.estimatedMinutes} min</span>
            {node.toolsRequired.length > 0 && <span className="inline-flex items-center gap-1.5"><Wrench aria-hidden="true" className="h-4 w-4" />{node.toolsRequired.join(", ")}</span>}
          </div>
          {node.partName && <p className="mt-4 text-sm text-ink"><strong>Part:</strong> {node.partName}</p>}
          <section aria-labelledby={`${node.id}-steps-title`} className="mt-5">
            <h3 id={`${node.id}-steps-title`} className="font-semibold text-ink">Repair / retest steps</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 leading-7 text-ink-soft">
              {node.steps.map((step, index) => <li key={`${node.id}-step-${index}`}>{step}</li>)}
            </ol>
          </section>
        </>
      )}

      <section aria-labelledby={`${node.id}-parts-tools-title`} className="mt-5 rounded-lg border border-line bg-canvas p-4">
        <h3 id={`${node.id}-parts-tools-title`} className="font-semibold text-ink">Parts &amp; Tools Needed</h3>
        {node.type === "resolution_diy" ? (
          <ul className="mt-2 space-y-1 text-sm leading-6 text-ink-soft">
            <li><strong className="text-ink">Parts / supplies:</strong> {node.partName ?? "No replacement part is identified in this resolution."}</li>
            <li><strong className="text-ink">Tools:</strong> {node.toolsRequired.length > 0 ? node.toolsRequired.join(", ") : "No special tools are listed."}</li>
          </ul>
        ) : (
          <p className="mt-2 text-sm leading-6 text-ink-soft">Parts and tools should be confirmed by a qualified technician after model-specific inspection; no part is pre-diagnosed here.</p>
        )}
      </section>

      <CostTable node={node} />
      <p className="mt-3 rounded-lg border border-safety-300 bg-canvas p-3 text-sm leading-6 text-ink-soft" aria-label="Regional electrical safety guidance">
        {getMarketSafetyGuidance(market)}
      </p>
      <div className="mt-5"><SourceVerificationPanel tree={tree} node={node} /></div>
      <VoteFeedbackWidget treeId={tree.id} nodeId={node.id} />
      {!isPro && technicianBriefSection}
      {isFinalStep && <p className="mt-4 text-sm text-ink-soft">End of this diagnostic path.</p>}
      <button
        type="button"
        onClick={onRestart}
        className="mt-5 inline-flex min-h-[56px] items-center justify-center gap-2 rounded-md border border-line bg-canvas px-5 py-3 font-semibold text-ink hover:border-primary-500 hover:bg-primary-50"
      >
        <RotateCcw aria-hidden="true" className="h-5 w-5" />
        Start this diagnostic again
      </button>
    </article>
  );
}
