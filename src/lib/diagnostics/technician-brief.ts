import type { DiagnosticTree, ResolutionDiyNode, ResolutionProNode } from "@/types/diagnostic";

export interface TechnicianBriefAnswer {
  nodeId: string;
  title: string;
  prompt: string;
  answer: string;
}

export interface TechnicianBriefSafetyCheck {
  gateId: string;
  title: string;
  checkedItems: string[];
}

export function buildTechnicianBrief(
  tree: DiagnosticTree,
  node: ResolutionDiyNode | ResolutionProNode,
  answers: readonly TechnicianBriefAnswer[],
  safetyChecks: readonly TechnicianBriefSafetyCheck[],
): string {
  const partsAndTools = node.type === "resolution_diy"
    ? [
        `Parts / supplies: ${node.partName ?? "No replacement part is identified in this resolution."}`,
        `Tools: ${node.toolsRequired.length > 0 ? node.toolsRequired.join(", ") : "No special tools are listed."}`,
      ]
    : [
        "Parts / supplies: Confirm after model-specific inspection; no part is pre-diagnosed here.",
        "Tools: Professional diagnostic equipment and model-specific tools as required by the technician.",
      ];

  const answerLines = answers.length > 0
    ? answers.map((answer) => `- ${answer.title} — ${answer.prompt}: ${answer.answer}`)
    : ["- No diagnostic questions were answered on this path."];
  const safetyLines = safetyChecks.length > 0
    ? safetyChecks.map((check) => `- ${check.title}: ${check.checkedItems.length > 0 ? check.checkedItems.join("; ") : "gate completed"}`)
    : ["- No mandatory safety gate was required on this path."];
  const technicianNotes = node.type === "resolution_pro" && node.whatToTellTechnician.length > 0
    ? ["What to share with the technician:", ...node.whatToTellTechnician.map((item) => `- ${item}`), ""]
    : [];
  const certainty = node.certaintyLevel === "confirmed_fault" ? "confirmed observation" : "possible cause, not confirmed";

  return [
    "FaultFlow — Technician Brief",
    `Appliance / diagnostic: ${tree.title}`,
    `Brand: ${tree.brand}${tree.brandAliases?.length ? ` (shared guidance also covers ${tree.brandAliases.join(", ")})` : ""}`,
    "Model / serial: Not collected in this diagnostic. Bring the rating-plate model number / E-Nr and serial number if available.",
    `Diagnostic code / symptom: ${tree.errorCode ?? tree.title}`,
    `Suspected fault or outcome: ${node.title} (${certainty})`,
    `Summary: ${node.summary}`,
    "",
    "Answers from guided checks:",
    ...answerLines,
    "",
    "Safety checks completed:",
    ...safetyLines,
    "",
    ...technicianNotes,
    "Parts & tools needed:",
    ...partsAndTools.map((item) => `- ${item}`),
    "",
    "Please verify the exact model and manufacturer guidance before quoting or carrying out work. This brief records the homeowner's path; it is not an independent diagnosis.",
  ].join("\n");
}
