"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { DiagnosticTree, QuestionOption } from "@/types/diagnostic";
import type { TechnicianBriefAnswer, TechnicianBriefSafetyCheck } from "@/lib/diagnostics/technician-brief";
import { SafetyGateCard } from "./SafetyGateCard";
import { QuestionCard } from "./QuestionCard";
import { ResolutionCard } from "./ResolutionCard";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useFlowyOptional } from "@/components/mascot/FlowyProvider";
import { clearResumeProgress, readResumeProgressForTree, saveResumeProgress } from "@/lib/mascot/resume-tracker";
import { trackGoogleAdsEvent } from "@/lib/analytics/google-ads";

/**
 * Interactive diagnostic engine (client component).
 *
 * - Renders one focused step at a time over a static server-rendered shell.
 * - History is an explicit node-id stack: breadcrumbs index into it for
 *   backtracking, and reset restarts at the tree's start node.
 * - Step transitions are announced through an aria-live="polite" region.
 * - Each new step moves keyboard focus to its heading (without scrolling the
 *   page unexpectedly) so screen-reader and keyboard users land on the new
 *   question instead of the button they just pressed.
 * - Safety-gate enforcement lives in SafetyGateCard (UI disabled state +
 *   handler guard); this component additionally refuses unknown node ids.
 */

function computeMaxDepth(tree: DiagnosticTree): number {
  const depthCache = new Map<string, number>();
  function depth(nodeId: string, visiting: Set<string>): number {
    if (depthCache.has(nodeId)) return depthCache.get(nodeId) as number;
    const node = tree.nodes[nodeId];
    if (!node || visiting.has(nodeId)) return 0;
    visiting.add(nodeId);
    const nextIds =
      node.type === "safety_gate"
        ? [node.nextNodeId]
        : node.type === "question"
          ? node.options.map((option) => option.nextNodeId)
          : [];
    let result = 1;
    for (const nextId of nextIds) {
      result = Math.max(result, 1 + depth(nextId, visiting));
    }
    visiting.delete(nodeId);
    depthCache.set(nodeId, result);
    return result;
  }
  return depth(tree.startNodeId, new Set());
}

export function DiagnosticEngine({ tree }: { tree: DiagnosticTree }) {
  const { locale, t } = useI18n();
  const triggerSafetyMode = useFlowyOptional()?.triggerSafetyMode;
  const [history, setHistory] = useState<string[]>([tree.startNodeId]);
  const [answers, setAnswers] = useState<TechnicianBriefAnswer[]>([]);
  const [safetyChecks, setSafetyChecks] = useState<TechnicianBriefSafetyCheck[]>([]);
  const [announcement, setAnnouncement] = useState("");

  const currentNodeId = history[history.length - 1] ?? tree.startNodeId;
  const node = tree.nodes[currentNodeId];
  const isAtResolution = node?.type === "resolution_diy" || node?.type === "resolution_pro";
  const maxDepth = useMemo(() => computeMaxDepth(tree), [tree]);

  useEffect(() => {
    if (typeof window === "undefined" || new URLSearchParams(window.location.search).get("resume") !== "1") return;
    const restoreTimer = window.setTimeout(() => {
      const progress = readResumeProgressForTree(tree);
      if (!progress) return;
      setHistory(progress.history);
      setAnswers(progress.answers);
      setSafetyChecks(progress.safetyChecks);
      const resumedNode = tree.nodes[progress.history[progress.history.length - 1]];
      setAnnouncement(`Resumed diagnosis at ${resumedNode?.title ?? tree.title}`);
    }, 0);
    return () => window.clearTimeout(restoreTimer);
  }, [tree]);

  useEffect(() => {
    if (!triggerSafetyMode) return;
    const active = node?.type === "safety_gate";
    triggerSafetyMode(active);
    return () => {
      if (active) triggerSafetyMode(false);
    };
  }, [node?.type, triggerSafetyMode]);

  useEffect(() => {
    if (isAtResolution) {
      clearResumeProgress(tree.id);
      return;
    }
    if (history.length > 1) saveResumeProgress(tree, history, answers, safetyChecks);
  }, [answers, history, isAtResolution, safetyChecks, tree]);

  useEffect(() => {
    if (!isAtResolution || !node) return;
    trackGoogleAdsEvent("diagnostic_tree_completed", `${tree.id}:${node.id}`);
  }, [isAtResolution, node, tree.id]);

  useEffect(() => {
    if (history.length <= 1) return;
    const heading = document.getElementById(`${currentNodeId}-title`);
    if (!heading) return;
    heading.focus({ preventScroll: true });
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    heading.scrollIntoView?.({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }, [currentNodeId, history.length]);

  function advance(nextNodeId: string): void {
    // Defensive guard: unknown ids never render (validator also guarantees this).
    const nextNode = tree.nodes[nextNodeId];
    if (!nextNode) return;
    setHistory((previous) => [...previous, nextNodeId]);
    setAnnouncement(nextNode.title);
  }

  function selectOption(option: QuestionOption): void {
    if (node?.type !== "question") return;
    setAnswers((previous) => [...previous.filter((answer) => answer.nodeId !== node.id), {
      nodeId: node.id,
      title: node.title,
      prompt: node.prompt,
      answer: option.label,
    }]);
    advance(option.nextNodeId);
  }

  function acknowledgeSafetyGate(nextNodeId: string, checkedItems: string[]): void {
    if (node?.type !== "safety_gate") return;
    setSafetyChecks((previous) => [...previous.filter((check) => check.gateId !== node.id), {
      gateId: node.id,
      title: node.title,
      checkedItems,
    }]);
    advance(nextNodeId);
  }

  function goBackTo(index: number): void {
    const target = tree.nodes[history[index]];
    if (!target || index < 0 || index >= history.length) return;
    const retainedNodes = new Set(history.slice(0, index + 1));
    setHistory(history.slice(0, index + 1));
    setAnswers((previous) => previous.filter((answer) => retainedNodes.has(answer.nodeId)));
    setSafetyChecks((previous) => previous.filter((check) => retainedNodes.has(check.gateId)));
    if (index === 0) clearResumeProgress(tree.id);
    setAnnouncement(`Returned to: ${target.title}`);
  }

  function reset(): void {
    const startNode = tree.nodes[tree.startNodeId];
    clearResumeProgress(tree.id);
    setHistory([tree.startNodeId]);
    setAnswers([]);
    setSafetyChecks([]);
    setAnnouncement(`${t("diagnostic.restart")}: ${startNode?.title ?? t("diagnostic.start")}`);
  }

  const progressPercent = Math.min(100, Math.round((history.length / maxDepth) * 100));
  return (
    <section
      aria-label={t("diagnostic.interactive")}
      className="border-y border-line bg-canvas py-4 sm:py-6"
    >
      <nav aria-label={t("diagnostic.steps")} className="overflow-x-auto">
        <ol className="flex min-w-max items-center gap-1 text-sm">
          {history.map((historyId, index) => {
            const historyNode = tree.nodes[historyId];
            if (!historyNode) return null;
            const isCurrent = index === history.length - 1;
            const isFirst = index === 0;
            return (
              <li key={`${historyId}-${index}`} className="flex items-center gap-1">
                {index > 0 && (
                  <span aria-hidden="true" className="text-ink-soft">
                    <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </span>
                )}
                {isCurrent ? (
                  <span aria-current="step" className="max-w-[180px] truncate rounded-md bg-primary-50 px-2 py-1 font-medium text-primary-800">
                    {isFirst ? t("diagnostic.start") : historyNode.title}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => goBackTo(index)}
                    title={historyNode.title}
                    className="inline-flex min-h-11 max-w-[160px] items-center truncate rounded-md px-2 text-ink-soft underline decoration-line underline-offset-2 hover:text-primary-700"
                  >
                    {isFirst ? t("diagnostic.start") : historyNode.title}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <div
        role="progressbar"
        aria-label={t("diagnostic.progress")}
        aria-valuemin={1}
        aria-valuemax={maxDepth}
        aria-valuenow={Math.min(history.length, maxDepth)}
        aria-valuetext={t("diagnostic.stepOf", { step: history.length, total: maxDepth })}
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-canvas-muted"
      >
        <div
          aria-hidden="true"
          className="h-full w-full origin-left rounded-full bg-primary-500 transition-transform duration-300 motion-reduce:transition-none rtl:origin-right"
          style={{ transform: `scaleX(${progressPercent / 100})` }}
        />
      </div>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
        <p aria-hidden="true">{t("diagnostic.stepOf", { step: history.length, total: maxDepth })}</p>
        {history.length > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => goBackTo(history.length - 2)}
              className="inline-flex min-h-11 items-center rounded-md px-3 font-semibold text-primary-700 hover:bg-primary-50"
            >
              {t("diagnostic.back")}
            </button>
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-11 items-center rounded-md px-3 font-medium text-primary-700 hover:bg-primary-50"
            >
              {t("diagnostic.restart")}
            </button>
          </div>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {locale !== "en" && (
        <p className="mt-4 rounded-md border border-line bg-canvas-muted px-3 py-2 text-xs leading-5 text-ink-soft">
          {t("technical.sourceLanguageNote")}
        </p>
      )}

      <div className="mt-5">
        {node?.type === "safety_gate" && (
          <SafetyGateCard key={node.id} node={node} onAcknowledge={acknowledgeSafetyGate} />
        )}
        {node?.type === "question" && <QuestionCard key={node.id} node={node} onSelect={selectOption} />}
        {isAtResolution && node && (
          <ResolutionCard
            key={node.id}
            node={node}
            tree={tree}
            onRestart={reset}
            answers={answers}
            safetyChecks={safetyChecks}
            isFinalStep={true}
          />
        )}
      </div>
    </section>
  );
}
