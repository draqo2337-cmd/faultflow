/**
 * Shared, strict TypeScript contracts for the FaultFlow diagnostic engine.
 * Mirrors spec §6. Every seed tree in `src/data/trees/` must satisfy these
 * interfaces and pass `scripts/validate-trees.ts` graph-integrity checks.
 */

export type ApplianceType =
  | "washer"
  | "dishwasher"
  | "dryer"
  | "refrigerator"
  | "oven"
  | "microwave"
  | "air_conditioner"
  | "small_appliance";
export type CurrencyCode = "USD" | "GBP";
export type CertaintyLevel = "confirmed_fault" | "possible_cause";
export type VerificationStatus = "verified" | "needs_review";
export type ConfidenceLevel = "insufficient_data" | "low" | "moderate" | "high";
export type DiagnosticDiagramId =
  | "washer-drain-filter"
  | "water-inlet-screen"
  | "dishwasher-sump-filter"
  | "dryer-airflow-vent"
  | "fridge-coils-airflow"
  | "oven-breaker-sensor"
  | "ac-filter-clearance"
  | "rating-plate-locations";

export interface SourceReference {
  id: string;
  title: string;
  publisher: string;
  /** e.g., "Bosch Front-Load Washer User Manual — Error Codes Table" */
  documentRef: string;
  /** Direct public link to the cited manufacturer document or model-manual lookup. */
  url: string;
  scope: "error_code" | "diagnostic_procedure" | "compatible_models" | "repair_guidance";
  verificationStatus: VerificationStatus;
}

export interface CostEstimateRange {
  min: number;
  max: number;
}

export interface RegionalCostEstimate {
  USD: CostEstimateRange;
  GBP: CostEstimateRange;
}

export interface SafetyGateNode {
  id: string;
  type: "safety_gate";
  title: string;
  warningSummary: string;
  checklistItems: {
    id: string;
    label: string;
    required: boolean;
  }[];
  nextNodeId: string;
}

export interface QuestionOption {
  label: string;
  description?: string;
  nextNodeId: string;
}

export interface QuestionNode {
  id: string;
  type: "question";
  title: string;
  prompt: string;
  estimatedMinutes: number;
  toolsRequired: string[];
  /** Step-by-step instructions for this check. */
  howToCheck?: string[];
  /** Optional inline schematic for this physical inspection step. */
  diagramId?: DiagnosticDiagramId;
  options: QuestionOption[];
  sourceRefIds: string[];
  /**
   * Safety-gate precondition for this node's instructions.
   *
   * Defaults to `true` whenever the node carries instructions (`howToCheck`):
   * the graph validator then requires a safety_gate earlier on every path.
   * Set to `false` ONLY for steps that involve nothing more than normal
   * operation from outside the machine (door, buttons, display, listening).
   */
  requiresSafetyGate?: boolean;
}

export interface ResolutionDiyNode {
  id: string;
  type: "resolution_diy";
  title: string;
  certaintyLevel: CertaintyLevel;
  summary: string;
  steps: string[];
  /** Optional inline schematic for this repair or retest step. */
  diagramId?: DiagnosticDiagramId;
  partName?: string;
  toolsRequired: string[];
  estimatedMinutes: number;
  estimatedDiyCost: RegionalCostEstimate;
  estimatedProCost: RegionalCostEstimate;
  sourceRefIds: string[];
  /**
   * Safety-gate precondition for this node's fix steps — same semantics as on
   * QuestionNode. Defaults to `true` because every DIY resolution has steps.
   */
  requiresSafetyGate?: boolean;
}

export interface ResolutionProNode {
  id: string;
  type: "resolution_pro";
  title: string;
  certaintyLevel: CertaintyLevel;
  hazardReason: string;
  summary: string;
  /** Optional inline schematic for safe orientation only; never a repair instruction. */
  diagramId?: DiagnosticDiagramId;
  whatToTellTechnician: string[];
  estimatedProCost: RegionalCostEstimate;
  sourceRefIds: string[];
}

export type DiagnosticNode =
  | SafetyGateNode
  | QuestionNode
  | ResolutionDiyNode
  | ResolutionProNode;

export interface DiagnosticTree {
  id: string;
  slug: string;
  brand: string;
  /** Other brand routes whose cited code guidance is represented by this shared tree. */
  brandAliases?: string[];
  applianceType: ApplianceType;
  errorCode?: string;
  symptomKeywords: string[];
  title: string;
  summary: string;
  compatibleModelPrefixes: {
    prefix: string;
    seriesName: string;
    verificationStatus: VerificationStatus;
  }[];
  difficulty: "easy" | "moderate" | "advanced";
  estimatedTimeMinutes: number;
  safetyPrerequisites: string[];
  /** ISO date string YYYY-MM-DD when the public documentation was last checked. */
  lastCheckedAt: string;
  verificationStatus: VerificationStatus;
  /** Present only after a human technician has reviewed the tree against exact model documentation. */
  humanReview?: {
    reviewerName: string;
    /** ISO date string YYYY-MM-DD */
    reviewedAt: string;
  };
  sources: SourceReference[];
  startNodeId: string;
  nodes: Record<string, DiagnosticNode>;
  faqs: { question: string; answer: string }[];
}

export interface PublicVoteStats {
  treeId: string;
  nodeId: string;
  totalReports: number;
  /** Always 15 */
  minReportsRequired: number;
  hasSufficientData: boolean;
  /** Strictly null when totalReports < 15 */
  fixRatePercent: number | null;
  confidenceLevel: ConfidenceLevel;
  needsEditorialReview: boolean;
}
