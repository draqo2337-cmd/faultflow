import type { ModelScopeConfidence } from "@/types/catalog";

type Props = { confidence: ModelScopeConfidence };

const copy: Record<ModelScopeConfidence, { label: string; explanation: string }> = {
  model_series_cited: {
    label: "Model series cited",
    explanation: "The cited manufacturer source names one or more affected model series.",
  },
  brand_wide_general: {
    label: "General brand guidance",
    explanation: "The cited source does not name exact affected model series. Confirm the code against your model's manual.",
  },
};

export function ModelScopeBadge({ confidence }: Props) {
  const { label, explanation } = copy[confidence];
  return <span
    aria-label={`${label}. ${explanation}`}
    className="inline-flex items-center rounded-full border border-line bg-canvas-muted px-2.5 py-1 text-xs font-semibold text-ink"
    title={explanation}
  >
    {label}
  </span>;
}
