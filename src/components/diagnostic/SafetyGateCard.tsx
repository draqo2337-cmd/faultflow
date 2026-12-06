"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";
import type { SafetyGateNode } from "@/types/diagnostic";
import { getMarketSafetyGuidance } from "@/lib/market/market";
import { useMarket } from "@/lib/market/market-context";
import { useI18n } from "@/lib/i18n/i18n-context";

interface SafetyGateCardProps {
  node: SafetyGateNode;
  onAcknowledge: (nextNodeId: string, checkedItems: string[]) => void;
}

/**
 * A non-bypassable safety interlock. The disabled button is only a visual
 * affordance: handleContinue independently checks every required item before
 * calling the engine, so a synthetic click cannot skip the gate.
 */
export function SafetyGateCard({ node, onAcknowledge }: SafetyGateCardProps) {
  const { market } = useMarket();
  const { t } = useI18n();
  const [checkedItems, setCheckedItems] = useState<ReadonlySet<string>>(new Set());
  const requiredItems = node.checklistItems.filter((item) => item.required);
  const allRequiredChecked = requiredItems.every((item) => checkedItems.has(item.id));

  function toggleItem(itemId: string): void {
    setCheckedItems((previous) => {
      const next = new Set(previous);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  }

  function handleContinue(): void {
    if (!allRequiredChecked) return;
    onAcknowledge(node.nextNodeId, node.checklistItems.filter((item) => checkedItems.has(item.id)).map((item) => item.label));
  }

  return (
    <article
      aria-labelledby={`${node.id}-title`}
      className="rounded-lg border-2 border-safety-500 bg-safety-50 p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle aria-hidden="true" className="mt-1 h-6 w-6 shrink-0 text-safety-700" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-safety-800">
            {t("diagnostic.safetyGate")}
          </p>
          <h2 id={`${node.id}-title`} tabIndex={-1} className="mt-1 scroll-mt-24 text-xl font-semibold text-ink">
            {node.title}
          </h2>
        </div>
      </div>

      <p className="mt-4 leading-7 text-ink">{node.warningSummary}</p>
      <p className="mt-3 rounded-md border border-safety-300 bg-canvas p-3 text-sm leading-6 text-ink-soft" aria-label={t("diagnostic.regionalSafety")}>
        {getMarketSafetyGuidance(market)}
      </p>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-ink">
          {t("diagnostic.confirm")}
        </legend>
        <ul className="mt-3 space-y-2">
          {node.checklistItems.map((item) => (
            <li key={item.id}>
              <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-md border border-safety-300 bg-canvas px-4 py-3 text-ink transition-colors hover:border-safety-600">
                <input
                  type="checkbox"
                  aria-label={item.label}
                  checked={checkedItems.has(item.id)}
                  onChange={() => toggleItem(item.id)}
                  className="h-5 w-5 shrink-0 accent-safety-700"
                />
                <span className="flex-1">{item.label}</span>
                {item.required ? (
                  <span className="text-xs font-medium text-safety-800">{t("diagnostic.required")}</span>
                ) : (
                  <span className="text-xs text-ink-soft">{t("diagnostic.optional")}</span>
                )}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <button
        type="button"
        onClick={handleContinue}
        disabled={!allRequiredChecked}
        className="mt-5 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-md bg-safety-action px-5 py-3 font-semibold text-white transition-colors hover:bg-safety-action-hover disabled:cursor-not-allowed disabled:bg-safety-300 disabled:text-safety-900"
      >
        <ShieldCheck aria-hidden="true" className="h-5 w-5" />
        {t("diagnostic.continue")}
        <ArrowRight aria-hidden="true" className="h-5 w-5" />
      </button>
      {!allRequiredChecked && (
        <p role="status" className="mt-3 text-sm text-safety-900">
          {t("diagnostic.requiredRemaining", { count: requiredItems.length - requiredItems.filter((item) => checkedItems.has(item.id)).length })}
        </p>
      )}
    </article>
  );
}
