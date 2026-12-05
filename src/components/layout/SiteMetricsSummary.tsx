import type { SiteMetrics } from "@/lib/metrics";

const METRIC_LABELS = [
  ["interactiveTrees", "Interactive trees"],
  ["errorCodeEntries", "Error-code entries"],
  ["brandsListed", "Brands listed"],
  ["categoriesCovered", "Categories covered"],
  ["linkedSources", "Linked source references"],
] as const satisfies ReadonlyArray<readonly [keyof SiteMetrics, string]>;

export function SiteMetricsSummary({
  metrics,
  className = "",
}: {
  metrics: SiteMetrics;
  className?: string;
}) {
  return (
    <dl className={`grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 ${className}`.trim()}>
      {METRIC_LABELS.map(([key, label]) => (
        <div key={key} className="rounded-xl border border-line bg-canvas px-4 py-3">
          <dt className="text-xs leading-5 text-ink-soft">{label}</dt>
          <dd className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">{metrics[key]}</dd>
        </div>
      ))}
    </dl>
  );
}
