import type {
  DiagnosticNode,
  DiagnosticTree,
  ResolutionDiyNode,
  ResolutionProNode,
} from "@/types/diagnostic";

/**
 * Graph-integrity validator for diagnostic trees (spec §7 / QA areas 1–3).
 *
 * Structural checks
 *  - valid startNodeId that is a safety_gate or question
 *  - zero broken nextNodeId links, zero unreachable orphan nodes
 *  - zero cycles
 *  - every non-resolution node has an outgoing link (no dead ends), so every
 *    path ends at a resolution_diy or resolution_pro node
 *  - every node key matches its `id`
 *
 * Provenance checks
 *  - lastCheckedAt is a real YYYY-MM-DD public-document check date that is not in the future
 *  - every cited public source has an absolute HTTP(S) URL
 *  - a tree marked verified includes a named reviewer and review date
 *  - the tree cites at least one source; source ids are unique
 *  - every sourceRefId exists; every question/resolution cites at least one
 *
 * Safety checks
 *  - safety gates carry at least one required checklist item
 *  - a node whose instructions need isolation (power/water off) is preceded by
 *    an acknowledged safety_gate on EVERY path from the start
 *  - questions offer at least two options; slugs are URL-safe
 */

export type TreeValidationCode =
  | "invalid_last_checked_date"
  | "future_last_checked_date"
  | "invalid_human_review"
  | "missing_human_review"
  | "invalid_source_url"
  | "no_sources"
  | "duplicate_source_id"
  | "invalid_slug"
  | "invalid_brand"
  | "invalid_appliance_type"
  | "invalid_start_node"
  | "invalid_start_node_type"
  | "node_key_mismatch"
  | "empty_safety_checklist"
  | "no_required_safety_items"
  | "no_options"
  | "too_few_options"
  | "empty_option_label"
  | "broken_link"
  | "no_source_refs"
  | "missing_source"
  | "invalid_cost_range"
  | "empty_diy_steps"
  | "empty_pro_brief"
  | "invalid_duration"
  | "missing_safety_gate"
  | "dead_end"
  | "cycle"
  | "orphan_node"
  | "duplicate_tree_id"
  | "duplicate_tree_url";

export interface TreeValidationIssue {
  treeId: string;
  code: TreeValidationCode;
  message: string;
  nodeId?: string;
}

export interface TreeValidationResult {
  treeId: string;
  ok: boolean;
  issues: TreeValidationIssue[];
}

export interface ValidateOptions {
  /** ISO date treated as "today" for the future-date check. Defaults to now. */
  today?: string;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BRAND_PATTERN = /^[a-z0-9]+$/;
const APPLIANCE_TYPES = new Set([
  "washer",
  "dishwasher",
  "dryer",
  "refrigerator",
  "oven",
  "microwave",
  "air_conditioner",
  "small_appliance",
]);

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function isResolution(node: DiagnosticNode): node is ResolutionDiyNode | ResolutionProNode {
  return node.type === "resolution_diy" || node.type === "resolution_pro";
}

/**
 * True when a node's instructions must be shielded by an acknowledged safety
 * gate. Fail-safe default: any node carrying instructions requires a gate
 * unless it explicitly opts out with `requiresSafetyGate: false`.
 */
export function requiresSafetyGate(node: DiagnosticNode): boolean {
  if (node.type === "question") {
    if (node.requiresSafetyGate === false) return false;
    return Boolean(node.howToCheck && node.howToCheck.length > 0);
  }
  if (node.type === "resolution_diy") {
    if (node.requiresSafetyGate === false) return false;
    return node.steps.length > 0;
  }
  return false;
}

export function outgoingNodeIds(node: DiagnosticNode): string[] {
  if (node.type === "safety_gate") return [node.nextNodeId];
  if (node.type === "question") return node.options.map((option) => option.nextNodeId);
  return [];
}

export function treeUrlPath(tree: DiagnosticTree): string {
  return `/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`;
}

export function validateTree(tree: DiagnosticTree, options: ValidateOptions = {}): TreeValidationResult {
  const issues: TreeValidationIssue[] = [];
  const push = (code: TreeValidationCode, message: string, nodeId?: string): void => {
    issues.push({ treeId: tree.id, code, message, nodeId });
  };
  const nodes = tree.nodes;

  /* ── Tree-level metadata ─────────────────────────────────────────────── */
  if (!isValidIsoDate(tree.lastCheckedAt)) {
    push(
      "invalid_last_checked_date",
      `lastCheckedAt must be a real date in YYYY-MM-DD form, got "${tree.lastCheckedAt}"`,
    );
  } else if (tree.lastCheckedAt > (options.today ?? toIsoDate(new Date()))) {
    push("future_last_checked_date", `lastCheckedAt "${tree.lastCheckedAt}" is in the future`);
  }
  if (tree.verificationStatus === "verified" && !tree.humanReview) {
    push("missing_human_review", "a human-technician-verified tree must record reviewer name and review date");
  }
  if (tree.humanReview) {
    if (
      tree.humanReview.reviewerName.trim().length === 0 ||
      !isValidIsoDate(tree.humanReview.reviewedAt) ||
      tree.humanReview.reviewedAt > (options.today ?? toIsoDate(new Date()))
    ) {
      push("invalid_human_review", "humanReview must include a reviewer name and a valid, non-future YYYY-MM-DD review date");
    }
  }
  if (!SLUG_PATTERN.test(tree.slug)) {
    push("invalid_slug", `slug must be lowercase kebab-case, got "${tree.slug}"`);
  }
  if (!BRAND_PATTERN.test(tree.brand)) {
    push("invalid_brand", `brand must be a lowercase token, got "${tree.brand}"`);
  }
  if (!APPLIANCE_TYPES.has(tree.applianceType)) {
    push("invalid_appliance_type", `unknown applianceType "${tree.applianceType}"`);
  }
  if (tree.sources.length === 0) {
    push("no_sources", "tree must cite at least one technical source");
  }
  const sourceIds = new Set<string>();
  for (const source of tree.sources) {
    if (sourceIds.has(source.id)) {
      push("duplicate_source_id", `source id "${source.id}" is used more than once`);
    }
    sourceIds.add(source.id);
    try {
      const url = new URL(source.url);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        push("invalid_source_url", `source "${source.id}" must link to an HTTP(S) URL`);
      }
    } catch {
      push("invalid_source_url", `source "${source.id}" must have a valid absolute HTTP(S) URL`);
    }
  }

  /* ── Start node ──────────────────────────────────────────────────────── */
  const start = nodes[tree.startNodeId];
  if (!start) {
    push("invalid_start_node", `startNodeId "${tree.startNodeId}" does not exist in nodes`);
  } else if (start.type !== "safety_gate" && start.type !== "question") {
    push(
      "invalid_start_node_type",
      `start node must be a safety_gate or question, got "${start.type}"`,
      start.id,
    );
  }

  /* ── Node-level checks ───────────────────────────────────────────────── */
  for (const [key, node] of Object.entries(nodes)) {
    if (node.id !== key) {
      push("node_key_mismatch", `node stored under key "${key}" declares id "${node.id}"`, key);
    }
    if (node.type === "safety_gate") {
      if (node.checklistItems.length === 0) {
        push("empty_safety_checklist", "safety_gate has no checklist items", node.id);
      } else if (!node.checklistItems.some((item) => item.required)) {
        push(
          "no_required_safety_items",
          "safety_gate has checklist items but none is marked required=true",
          node.id,
        );
      }
    }

    if (node.type === "question") {
      if (node.options.length === 0) {
        push("no_options", "question node has no options", node.id);
      } else if (node.options.length < 2) {
        push("too_few_options", "a branching question needs at least two options", node.id);
      }
      if (node.options.some((option) => option.label.trim().length === 0)) {
        push("empty_option_label", "question has an option with an empty label", node.id);
      }
    }

    for (const to of outgoingNodeIds(node)) {
      if (!nodes[to]) {
        push("broken_link", `link target "${to}" does not exist in nodes`, node.id);
      }
    }

    if (node.type !== "safety_gate") {
      if (node.sourceRefIds.length === 0) {
        push("no_source_refs", "every question and resolution must cite at least one source", node.id);
      }
      for (const refId of node.sourceRefIds) {
        if (!sourceIds.has(refId)) {
          push("missing_source", `sourceRefId "${refId}" not found in tree.sources`, node.id);
        }
      }
    }

    if (node.type === "question" || node.type === "resolution_diy") {
      if (!Number.isInteger(node.estimatedMinutes) || node.estimatedMinutes < 0) {
        push(
          "invalid_duration",
          `estimatedMinutes must be a non-negative integer, got ${node.estimatedMinutes}`,
          node.id,
        );
      }
    }

    if (isResolution(node)) {
      for (const [field, estimate] of [
        ["estimatedProCost", node.estimatedProCost],
        ...(node.type === "resolution_diy" ? [["estimatedDiyCost", node.estimatedDiyCost] as const] : []),
      ] as const) {
        for (const currency of ["USD", "GBP"] as const) {
          const range = estimate[currency];
          if (!Number.isInteger(range.min) || !Number.isInteger(range.max) || range.min < 0 || range.min > range.max) {
            push(
              "invalid_cost_range",
              `${field}.${currency} range ${range.min}-${range.max} must be whole units with 0 <= min <= max`,
              node.id,
            );
          }
        }
      }
      if (node.type === "resolution_diy" && node.steps.length === 0) {
        push("empty_diy_steps", "resolution_diy has no steps", node.id);
      }
      if (node.type === "resolution_pro" && node.whatToTellTechnician.length === 0) {
        push("empty_pro_brief", "resolution_pro has no whatToTellTechnician items", node.id);
      }
    }

    if (!isResolution(node) && outgoingNodeIds(node).length === 0) {
      push("dead_end", `non-resolution node of type "${node.type}" has no outgoing link`, node.id);
    }
  }

  /* ── Reachability + safety-gate precondition on EVERY path ─────────────
   * BFS over (node, gateSeen) states. A node that needs isolation and is
   * reachable with gateSeen=false has at least one ungated path. */
  const reachable = new Set<string>();
  if (start) {
    const queue: Array<{ nodeId: string; gateSeen: boolean }> = [
      { nodeId: tree.startNodeId, gateSeen: false },
    ];
    const visited = new Set<string>([`${tree.startNodeId}|false`]);
    const flaggedForGate = new Set<string>();
    let cursor = 0;

    while (cursor < queue.length) {
      const { nodeId, gateSeen } = queue[cursor];
      cursor += 1;
      const node = nodes[nodeId];
      if (!node) continue;
      reachable.add(nodeId);

      if (requiresSafetyGate(node) && !gateSeen && !flaggedForGate.has(nodeId)) {
        flaggedForGate.add(nodeId);
        push(
          "missing_safety_gate",
          `"${node.id}" carries instructions that need power/water isolation, but no safety_gate precedes it on every path`,
          node.id,
        );
      }

      for (const to of outgoingNodeIds(node)) {
        if (!nodes[to]) continue;
        const nextGateSeen = gateSeen || node.type === "safety_gate";
        const stateKey = `${to}|${nextGateSeen}`;
        if (!visited.has(stateKey)) {
          visited.add(stateKey);
          queue.push({ nodeId: to, gateSeen: nextGateSeen });
        }
      }
    }
  }

  /* ── Cycles (iterative coloured DFS over every node) ─────────────────── */
  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const colour = new Map<string, number>();
  const cycleNodes = new Set<string>();

  for (const root of Object.keys(nodes)) {
    if ((colour.get(root) ?? WHITE) !== WHITE) continue;
    const stack: Array<{ nodeId: string; nextIndex: number }> = [{ nodeId: root, nextIndex: 0 }];
    colour.set(root, GRAY);

    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      const links = outgoingNodeIds(nodes[frame.nodeId]);
      if (frame.nextIndex >= links.length) {
        colour.set(frame.nodeId, BLACK);
        stack.pop();
        continue;
      }
      const to = links[frame.nextIndex];
      frame.nextIndex += 1;
      if (!nodes[to]) continue;
      const toColour = colour.get(to) ?? WHITE;
      if (toColour === GRAY) {
        cycleNodes.add(to);
      } else if (toColour === WHITE) {
        colour.set(to, GRAY);
        stack.push({ nodeId: to, nextIndex: 0 });
      }
    }
  }
  for (const nodeId of cycleNodes) {
    push("cycle", `node "${nodeId}" is part of a cycle`, nodeId);
  }

  /* ── Orphans ─────────────────────────────────────────────────────────── */
  for (const id of Object.keys(nodes)) {
    if (!reachable.has(id)) {
      push("orphan_node", `node "${id}" is unreachable from startNodeId`, id);
    }
  }

  return { treeId: tree.id, ok: issues.length === 0, issues };
}

export function validateAllTrees(
  trees: readonly DiagnosticTree[],
  options: ValidateOptions = {},
): TreeValidationResult[] {
  return trees.map((tree) => validateTree(tree, options));
}

/** Cross-tree checks: ids and canonical URLs must be unique across the registry. */
export function validateRegistry(trees: readonly DiagnosticTree[]): TreeValidationIssue[] {
  const issues: TreeValidationIssue[] = [];
  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();

  for (const tree of trees) {
    if (seenIds.has(tree.id)) {
      issues.push({
        treeId: tree.id,
        code: "duplicate_tree_id",
        message: `tree id "${tree.id}" is registered more than once`,
      });
    }
    seenIds.add(tree.id);

    const url = treeUrlPath(tree);
    if (seenUrls.has(url)) {
      issues.push({
        treeId: tree.id,
        code: "duplicate_tree_url",
        message: `canonical URL "${url}" is used by more than one tree`,
      });
    }
    seenUrls.add(url);
  }

  return issues;
}
