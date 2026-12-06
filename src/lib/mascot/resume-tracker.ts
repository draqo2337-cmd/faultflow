import type { TechnicianBriefAnswer, TechnicianBriefSafetyCheck } from "@/lib/diagnostics/technician-brief";
import { diagnosticTrees } from "@/data/trees";
import type { DiagnosticTree } from "@/types/diagnostic";

export const FLOWY_RESUME_STORAGE_KEY = "faultflow_flowy_diagnostic_resume_v1";
export const FLOWY_RESUME_EVENT = "faultflow:diagnostic-resume-change";
const SNAPSHOT_VERSION = 1 as const;
const MAX_HISTORY_LENGTH = 256;

export interface FlowyResumeProgress {
  version: typeof SNAPSHOT_VERSION;
  treeId: string;
  history: string[];
  answers: TechnicianBriefAnswer[];
  safetyChecks: TechnicianBriefSafetyCheck[];
  updatedAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 500;
}

function parseSnapshot(value: unknown): FlowyResumeProgress | null {
  if (!isRecord(value)
    || value.version !== SNAPSHOT_VERSION
    || !isNonEmptyString(value.treeId)
    || !Array.isArray(value.history)
    || value.history.length < 2
    || value.history.length > MAX_HISTORY_LENGTH
    || !value.history.every(isNonEmptyString)
    || !Array.isArray(value.answers)
    || value.answers.length > MAX_HISTORY_LENGTH
    || !Array.isArray(value.safetyChecks)
    || value.safetyChecks.length > MAX_HISTORY_LENGTH
    || typeof value.updatedAt !== "number"
    || !Number.isFinite(value.updatedAt)
    || value.updatedAt < 0) return null;

  const answers: TechnicianBriefAnswer[] = [];
  for (const answer of value.answers) {
    if (!isRecord(answer)
      || !isNonEmptyString(answer.nodeId)
      || !isNonEmptyString(answer.title)
      || !isNonEmptyString(answer.prompt)
      || !isNonEmptyString(answer.answer)) return null;
    answers.push({ nodeId: answer.nodeId, title: answer.title, prompt: answer.prompt, answer: answer.answer });
  }

  const safetyChecks: TechnicianBriefSafetyCheck[] = [];
  for (const check of value.safetyChecks) {
    if (!isRecord(check)
      || !isNonEmptyString(check.gateId)
      || !isNonEmptyString(check.title)
      || !Array.isArray(check.checkedItems)
      || check.checkedItems.length > 100
      || !check.checkedItems.every(isNonEmptyString)) return null;
    safetyChecks.push({ gateId: check.gateId, title: check.title, checkedItems: [...check.checkedItems] });
  }

  return {
    version: SNAPSHOT_VERSION,
    treeId: value.treeId,
    history: [...value.history],
    answers,
    safetyChecks,
    updatedAt: value.updatedAt,
  };
}

/**
 * Validates the recorded route against the registered graph and rebuilds answer
 * details from that graph. Local storage is untrusted and never controls a
 * node transition or supplies arbitrary technician-brief fields.
 */
function validateForTree(progress: FlowyResumeProgress, tree: DiagnosticTree): FlowyResumeProgress | null {
  if (progress.treeId !== tree.id || progress.history[0] !== tree.startNodeId) return null;

  const visitedNodes: string[] = [];
  let currentId = tree.startNodeId;
  for (const recordedId of progress.history) {
    if (recordedId !== currentId || visitedNodes.includes(recordedId)) return null;
    const node = tree.nodes[recordedId];
    if (!node) return null;
    visitedNodes.push(recordedId);
    const nextId = progress.history[visitedNodes.length];
    if (nextId === undefined) break;
    if (node.type === "safety_gate") {
      if (node.nextNodeId !== nextId) return null;
      currentId = node.nextNodeId;
    } else if (node.type === "question") {
      const option = node.options.find((candidate) => candidate.nextNodeId === nextId);
      if (!option) return null;
      currentId = option.nextNodeId;
    } else {
      return null;
    }
  }

  const currentNode = tree.nodes[progress.history[progress.history.length - 1]];
  if (!currentNode || currentNode.type === "resolution_diy" || currentNode.type === "resolution_pro") return null;

  const answerMap = new Map(progress.answers.map((answer) => [answer.nodeId, answer]));
  if (answerMap.size !== progress.answers.length) return null;
  const answers: TechnicianBriefAnswer[] = [];
  const safetyMap = new Map(progress.safetyChecks.map((check) => [check.gateId, check]));
  if (safetyMap.size !== progress.safetyChecks.length) return null;
  const safetyChecks: TechnicianBriefSafetyCheck[] = [];

  for (let index = 0; index < progress.history.length - 1; index += 1) {
    const nodeId = progress.history[index];
    const node = tree.nodes[nodeId];
    const nextId = progress.history[index + 1];
    if (!node) return null;

    if (node.type === "question") {
      const selected = node.options.find((option) => option.nextNodeId === nextId);
      const savedAnswer = answerMap.get(nodeId);
      if (!selected || !savedAnswer || savedAnswer.answer !== selected.label) return null;
      answers.push({ nodeId, title: node.title, prompt: node.prompt, answer: selected.label });
      answerMap.delete(nodeId);
    } else if (node.type === "safety_gate") {
      if (node.nextNodeId !== nextId) return null;
      const savedCheck = safetyMap.get(nodeId);
      if (!savedCheck || savedCheck.title !== node.title) return null;
      const allowedLabels = new Set(node.checklistItems.map((item) => item.label));
      if (savedCheck.checkedItems.some((item) => !allowedLabels.has(item))) return null;
      const checked = new Set(savedCheck.checkedItems);
      if (node.checklistItems.some((item) => item.required && !checked.has(item.label))) return null;
      safetyChecks.push({
        gateId: nodeId,
        title: node.title,
        checkedItems: node.checklistItems.filter((item) => checked.has(item.label)).map((item) => item.label),
      });
      safetyMap.delete(nodeId);
    } else {
      return null;
    }
  }

  if (answerMap.size > 0 || safetyMap.size > 0) return null;
  if (currentNode.type === "question" && progress.answers.some((answer) => answer.nodeId === currentNode.id)) return null;
  if (currentNode.type === "safety_gate" && progress.safetyChecks.some((check) => check.gateId === currentNode.id)) return null;

  return { ...progress, answers, safetyChecks };
}

export function readResumeProgress(): FlowyResumeProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FLOWY_RESUME_STORAGE_KEY);
    if (!raw) return null;
    return parseSnapshot(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

export function readResumeProgressForTree(tree: DiagnosticTree): FlowyResumeProgress | null {
  const progress = readResumeProgress();
  return progress ? validateForTree(progress, tree) : null;
}

/** Returns only a snapshot whose entire saved path is valid in a registered tree. */
export function readValidatedResumeProgress(): FlowyResumeProgress | null {
  const progress = readResumeProgress();
  if (!progress) return null;
  const tree = diagnosticTrees.find((candidate) => candidate.id === progress.treeId);
  return tree ? validateForTree(progress, tree) : null;
}

export function saveResumeProgress(
  tree: DiagnosticTree,
  history: readonly string[],
  answers: readonly TechnicianBriefAnswer[],
  safetyChecks: readonly TechnicianBriefSafetyCheck[],
): boolean {
  if (typeof window === "undefined") return false;
  const candidate = parseSnapshot({
    version: SNAPSHOT_VERSION,
    treeId: tree.id,
    history: [...history],
    answers: [...answers],
    safetyChecks: [...safetyChecks],
    updatedAt: Date.now(),
  });
  const validated = candidate ? validateForTree(candidate, tree) : null;
  if (!validated) return false;
  try {
    window.localStorage.setItem(FLOWY_RESUME_STORAGE_KEY, JSON.stringify(validated));
    window.dispatchEvent(new Event(FLOWY_RESUME_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function clearResumeProgress(treeId?: string): void {
  if (typeof window === "undefined") return;
  try {
    const progress = readResumeProgress();
    if (!progress || (treeId && progress.treeId !== treeId)) return;
    window.localStorage.removeItem(FLOWY_RESUME_STORAGE_KEY);
    window.dispatchEvent(new Event(FLOWY_RESUME_EVENT));
  } catch {
    // A blocked storage API must not interfere with the diagnostic engine.
  }
}
