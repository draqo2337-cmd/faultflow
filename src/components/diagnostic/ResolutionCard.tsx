import { AlertTriangle, CheckCircle2, Clock3, RotateCcw, ShieldAlert, Wrench } from "lucide-react";
import type {
  CostEstimateRange,
  CurrencyCode,
  DiagnosticTree,
  ResolutionDiyNode,
  ResolutionProNode,
} from "@/types/diagnostic";
import { SourceVerificationPanel } from "./SourceVerificationPanel";
import { VoteFeedbackWidget } from "./VoteFeedbackWidget";

interface ResolutionCardProps {
  node: ResolutionDiyNode | ResolutionProNode;
  tree: DiagnosticTree;
  onRestart: () => void;
  isFinalStep?: boolean;
}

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
        These are planning estimates, not live prices. Confirm the exact model, part, labour, and call-out charges locally.
      </p>
    </section>
  );
}

export function ResolutionCard({ node, tree, onRestart, isFinalStep = true }: ResolutionCardProps) {
  const isPro = node.type === "resolution_pro";
  const confirmed = node.certaintyLevel === "confirmed_fault";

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

      {isPro ? (
        <>
          <div role="alert" className="mt-5 flex items-start gap-3 rounded-md border border-pro-300 bg-canvas p-4">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-pro-700" />
            <div>
              <h3 className="font-semibold text-pro-900">Why DIY stops here</h3>
              <p className="mt-1 leading-6 text-ink">{node.hazardReason}</p>
            </div>
          </div>
          <section aria-labelledby={`${node.id}-technician-title`} className="mt-5">
            <h3 id={`${node.id}-technician-title`} className="font-semibold text-ink">What to tell the technician</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5 leading-6 text-ink-soft">
              {node.whatToTellTechnician.map((item, index) => <li key={`${node.id}-brief-${index}`}>{item}</li>)}
            </ul>
          </section>
        </>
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

      <CostTable node={node} />
      <div className="mt-5"><SourceVerificationPanel tree={tree} node={node} /></div>
      <VoteFeedbackWidget treeId={tree.id} nodeId={node.id} />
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
