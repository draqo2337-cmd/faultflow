"use client";

import { ArrowRight, Clock3, Wrench } from "lucide-react";
import type { QuestionNode, QuestionOption } from "@/types/diagnostic";
import { useI18n } from "@/lib/i18n/i18n-context";
import { DiagnosticDiagram } from "./diagrams/DiagnosticDiagram";

interface QuestionCardProps {
  node: QuestionNode;
  onSelect: (option: QuestionOption) => void;
}

export function QuestionCard({ node, onSelect }: QuestionCardProps) {
  const { t } = useI18n();
  return (
    <article aria-labelledby={`${node.id}-title`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <Clock3 aria-hidden="true" className="h-4 w-4" />
          {t("diagnostic.aboutMinutes", { minutes: node.estimatedMinutes })}
        </span>
        {node.toolsRequired.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <Wrench aria-hidden="true" className="h-4 w-4" />
            {node.toolsRequired.join(", ")}
          </span>
        )}
      </div>
      <h2 id={`${node.id}-title`} tabIndex={-1} className="mt-3 scroll-mt-24 text-2xl font-semibold tracking-tight text-ink">
        {node.title}
      </h2>
      <p className="mt-3 leading-7 text-ink-soft">{node.prompt}</p>

      {node.howToCheck && node.howToCheck.length > 0 && (
        <section aria-labelledby={`${node.id}-how-to`} className="mt-5 rounded-lg bg-canvas-muted p-4">
          <h3 id={`${node.id}-how-to`} className="font-semibold text-ink">
            {t("diagnostic.howToCheck")}
          </h3>
          <ol className="mt-3 list-decimal space-y-2 ps-5 leading-7 text-ink-soft">
            {node.howToCheck.map((instruction, index) => (
              <li key={`${node.id}-instruction-${index}`}>{instruction}</li>
            ))}
          </ol>
        </section>
      )}

      {node.diagramId && <DiagnosticDiagram id={node.diagramId} />}

      <fieldset className="mt-6">
        <legend className="font-semibold text-ink">{t("diagnostic.whatFound")}</legend>
        <div className="mt-3 space-y-3">
          {node.options.map((option) => (
            <button
              key={`${node.id}-${option.nextNodeId}-${option.label}`}
              type="button"
              aria-label={option.label}
              onClick={() => onSelect(option)}
              className="flex min-h-[56px] w-full items-center justify-between gap-4 rounded-lg border border-line bg-canvas px-4 py-3 text-start transition-colors hover:border-primary-500 hover:bg-primary-50"
            >
              <span>
                <span className="block font-medium text-ink">{option.label}</span>
                {option.description && (
                  <span className="mt-1 block text-sm leading-6 text-ink-soft">
                    {option.description}
                  </span>
                )}
              </span>
              <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 text-primary-600 rtl:rotate-180" />
            </button>
          ))}
        </div>
      </fieldset>
    </article>
  );
}
