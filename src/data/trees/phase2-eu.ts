import type {
  DiagnosticTree,
  QuestionNode,
  QuestionOption,
  RegionalCostEstimate,
  ResolutionDiyNode,
  ResolutionProNode,
  SafetyGateNode,
  SourceReference,
} from "@/types/diagnostic";

const DIY_COST: RegionalCostEstimate = {
  USD: { min: 0, max: 0 },
  GBP: { min: 0, max: 0 },
};
const PRO_COST: RegionalCostEstimate = {
  USD: { min: 120, max: 350 },
  GBP: { min: 95, max: 280 },
};
const CHECKED_ON = "2026-12-05";

type TreeSeed = Omit<
  DiagnosticTree,
  "symptomKeywords" | "compatibleModelPrefixes" | "lastCheckedAt" | "verificationStatus"
>;

function source(
  id: string,
  title: string,
  publisher: string,
  url: string,
  documentRef: string,
  scope: SourceReference["scope"],
): SourceReference {
  return { id, title, publisher, url, documentRef, scope, verificationStatus: "verified" };
}

function safetyGate(
  id: string,
  title: string,
  warningSummary: string,
  checklistLabels: string[],
  nextNodeId: string,
): SafetyGateNode {
  return {
    id,
    type: "safety_gate",
    title,
    warningSummary,
    checklistItems: checklistLabels.map((label, index) => ({
      id: `${id}-check-${index + 1}`,
      label,
      required: true,
    })),
    nextNodeId,
  };
}

function question(
  id: string,
  title: string,
  prompt: string,
  howToCheck: string[],
  options: QuestionOption[],
  sourceRefIds: string[],
  estimatedMinutes = 5,
): QuestionNode {
  return { id, type: "question", title, prompt, howToCheck, options, sourceRefIds, estimatedMinutes, toolsRequired: [] };
}

function diy(
  id: string,
  title: string,
  summary: string,
  steps: string[],
  sourceRefIds: string[],
  estimatedMinutes = 10,
): ResolutionDiyNode {
  return {
    id,
    type: "resolution_diy",
    title,
    certaintyLevel: "possible_cause",
    summary,
    steps,
    toolsRequired: [],
    estimatedMinutes,
    estimatedDiyCost: DIY_COST,
    estimatedProCost: PRO_COST,
    sourceRefIds,
  };
}

function pro(
  id: string,
  title: string,
  hazardReason: string,
  summary: string,
  whatToTellTechnician: string[],
  sourceRefIds: string[],
): ResolutionProNode {
  return {
    id,
    type: "resolution_pro",
    title,
    certaintyLevel: "possible_cause",
    hazardReason,
    summary,
    whatToTellTechnician,
    estimatedProCost: PRO_COST,
    sourceRefIds,
  };
}

function tree(seed: TreeSeed, extraKeywords: string[]): DiagnosticTree {
  return {
    ...seed,
    symptomKeywords: [seed.brand, seed.errorCode ?? "", seed.title, ...extraKeywords]
      .filter(Boolean)
      .map((value) => value.toLocaleLowerCase()),
    compatibleModelPrefixes: [],
    lastCheckedAt: CHECKED_ON,
    verificationStatus: "needs_review",
  };
}

const mieleWasherSources = [
  source(
    "miele-washer-f11-uk",
    "Fault F11 is shown on the washing machine display. The drain is restricted",
    "Miele UK",
    "https://www.miele.co.uk/support/customer-assistance/washing_machine-1243/all/fault_f11-93199759115",
    "UK washing-machine assistance page: F11 restricted drain; external hose, maximum delivery head, filter/pump checks and service escalation.",
    "error_code",
  ),
];
const mieleWasherRefs = mieleWasherSources.map((item) => item.id);

const bekoWasherSources = [
  source(
    "beko-washer-e18-b5w5841aw",
    "Washing Machine — User Manual, model B5W5841AW",
    "Beko UK",
    "https://storage.beko.co.uk/bekoupload/manuals/B5W5841A.pdf",
    "Official Beko-hosted model manual: E18 means the spin cycle was not initiated due to load imbalance; check and redistribute laundry, then retry spin.",
    "error_code",
  ),
  source(
    "beko-washer-e18-bmw89db",
    "Washing Machine — User Manual, model BMW89DB",
    "Beko",
    "https://www.beko.com/content/dam/italy-it-aem/italy-it-aemProductCatalog/product-documents/7004840094-BMW89DB/en-US-7004840094-MDM2-USER-MANUAL-FILE-en-US.pdf",
    "Official Beko-hosted EU manual independently defining E18 as a spin cycle not initiated due to load imbalance and recommending laundry redistribution.",
    "error_code",
  ),
];
const bekoWasherRefs = bekoWasherSources.map((item) => item.id);

const electroluxAegSources = [
  source(
    "electrolux-washer-e20-uk",
    "Washing Machine Not Draining Water – Error Code E20 or E21",
    "Electrolux UK Support",
    "https://support.electrolux.co.uk/support-articles/article/washing-machine-displays-error-code-e20-e21-or-c2-emits-2-beeps-or-2-flashes",
    "UK support article: E20 means water is not draining within the expected time; external hose, drain, user filter and service checks.",
    "error_code",
  ),
  source(
    "aeg-washer-e20-uk",
    "Washing Machine Not Draining Water – Error Code E20 or E21",
    "AEG UK Support",
    "https://support.aeg.co.uk/support-articles/article/washing-machine-displays-error-code-e20-e21-or-c2-emits-2-beeps-or-2-flashes",
    "Separate AEG UK support article verifies E20 drainage meaning and model-manual/service limits.",
    "error_code",
  ),
  source(
    "electrolux-washer-drain-uk",
    "How to Drain a Washing Machine or Washer Dryer (Step-by-Step Guide)",
    "Electrolux UK Support",
    "https://support.electrolux.co.uk/support-articles/article/how-to-drain-a-washing-machinewasher-dryer",
    "Consumer procedure guidance: switch off and disconnect mains, allow water to cool, use only the accessible filter procedure for the exact model, and refer unclear access to service.",
    "diagnostic_procedure",
  ),
];
const electroluxAegRefs = electroluxAegSources.map((item) => item.id);

const hotpointIndesitSources = [
  source(
    "hotpoint-washer-f05-uk",
    "Washing Machine Error Codes Troubleshooting Guide",
    "Hotpoint UK",
    "https://www.hotpoint.co.uk/service/washing-machine-repair/error-codes",
    "Official UK washing-machine code guide: F05 waste-pipe blockage or pump issue; handbook-qualified filter, waste hose and visible under-sink checks.",
    "error_code",
  ),
  source(
    "indesit-washer-f05-uk",
    "What do your washing machine error codes mean?",
    "Indesit Service UK",
    "https://indesitservice.co.uk/washing-machine-repair/error-codes",
    "Separate official UK Indesit code guide verifies F05 waste-pipe blockage or pump issue and model-qualified consumer checks.",
    "error_code",
  ),
  source(
    "indesit-washer-drain-uk",
    "Washing Machines Troubleshooting",
    "Indesit Service UK",
    "https://indesitservice.co.uk/washing-machine-repair/troubleshooting",
    "Official external drain troubleshooting: inspect the visible hose for blockage, kinks or bends and consult the model manual for hose position.",
    "diagnostic_procedure",
  ),
];
const hotpointIndesitRefs = hotpointIndesitSources.map((item) => item.id);

const boschSiemensSources = [
  source(
    "siemens-dishwasher-e24-e25-manual",
    "Instructions for use, document 9000 292 338 (8712 1)",
    "Siemens-Electrogeräte GmbH",
    "https://media3.bsh-group.com/Documents/9000292338_C.pdf",
    "Manufacturer-hosted Siemens manual: E24 blocked/kinked waste-water hose; E25 blocked waste-water pump or unlocked pump cover; exact model scope is not identified in the inspected text.",
    "error_code",
  ),
  source(
    "siemens-dishwasher-codes-ireland",
    "Error codes on Siemens Dishwashers",
    "Siemens Home Appliances Ireland",
    "https://www.siemens-home.bsh-group.com/ie/customer-service/support/troubleshooting/problems/dishcare/dishcare-error-codes",
    "Official Ireland code list names E24/E25 and directs users to the exact model manual; the inspected list does not define either code.",
    "error_code",
  ),
  source(
    "bosch-dishwasher-e24-e25-manual",
    "Dishwasher Instructions for use, document 9000417831_A",
    "Robert Bosch Hausgeräte GmbH",
    "https://media3.bosch-home.com/Documents/9000417831_A.pdf",
    "Manufacturer-hosted Bosch manual: E24 blocked/kinked waste-water hose; E25 blocked pump or pump cover not locked; exact model scope is not identified in the inspected text.",
    "error_code",
  ),
  source(
    "bosch-dishwasher-drain-uk",
    "Dishwasher not draining",
    "Bosch Home Appliances UK",
    "https://www.bosch-home.co.uk/en/c/spotlight/bltf81f598efaa53cd4/customer-service/get-support/dishwashers/not-draining",
    "Official UK consumer drainage guidance; filter/pump checks, glass-fragment hazard and model-specific pump-cover access limits.",
    "diagnostic_procedure",
  ),
];
const boschSiemensRefs = boschSiemensSources.map((item) => item.id);

const mieleDishwasherSources = [
  source(
    "miele-dishwasher-f70-uk",
    "The dishwasher display shows fault F70 (Waterproof system)",
    "Miele UK",
    "https://www.miele.co.uk/support/customer-assistance/dishwashing-1236/all/fault_f70_waterproof_system-92659753867",
    "Official UK dishwasher guidance: F70 means the Waterproof system has activated; close the stopcock, switch off/disconnect mains if safely possible, and contact Miele service.",
    "error_code",
  ),
  source(
    "miele-dishwasher-f70-manual",
    "Gebrauchsanweisung Geschirrspüler, document 09 298 370",
    "Miele Germany",
    "https://www.miele.de/forms2/de/sa/manuals-125.aspx?mNo=09298370&asDownload=1",
    "Miele-hosted dishwasher manual: F70 Waterproof system, close the water tap and contact Miele Customer Service; exact model applicability must be checked.",
    "repair_guidance",
  ),
];
const mieleDishwasherRefs = mieleDishwasherSources.map((item) => item.id);

const bekoDishwasherSources = [
  source(
    "beko-dishwasher-e01-gnfp3441",
    "Dishwasher User Manual, model GNFP3441",
    "Beko",
    "https://storage.beko.co.uk/bekoupload/manuals/GNFP3441.pdf",
    "Beko-hosted manual: E:01 means excess water entered or a leak occurred; the safety algorithm attempts to discharge water and persistent E:01 requires service.",
    "error_code",
  ),
  source(
    "beko-dishwasher-e01-bdis16030",
    "Dishwasher User Manual, model BDIS16030",
    "Beko UK",
    "https://storage.beko.co.uk/bekoupload/manuals/BDIS16030.pdf",
    "Beko-hosted manual: E01 is a chassis-water-filling fault; for continuous E01 isolate electricity, close the valve and contact authorised service; codes vary by model.",
    "error_code",
  ),
  source(
    "beko-dishwasher-e01-bdin37550wp",
    "Dishwasher User Manual BDIN37550WP",
    "Beko Czechia",
    "https://www.beko.com/content/dam/czechia-cz-aem/czechia-cz-aemProductCatalog/product-documents/7640893977-BDIN37550WP/en-GB-7640893977-MDM2-USER-MANUAL-FILE-en-GB.pdf",
    "Official Beko manual section 9.1 lists E01 with P1 and power-LED flashing, names a chassis water-filling fault and water-supply interruption, and gives supply-check/escalation actions. Evidence is limited to BDIN37550WP.",
    "error_code",
  ),
];
const bekoDishwasherRefs = bekoDishwasherSources.map((item) => item.id);

const electroluxZanussiDishwasherSources = [
  source(
    "electrolux-dishwasher-i20-uk",
    "Dishwasher displays error code i20, beeps twice, not draining",
    "Electrolux UK Support",
    "https://support.electrolux.co.uk/support-articles/article/dishwasher-displays-error-code-i20-c2-f2-or-al6-or-beeps-twice-not-draining",
    "Official Electrolux UK page: i20 is a drainage problem; lists external sink-spigot, filter and hose checks.",
    "error_code",
  ),
  source(
    "zanussi-dishwasher-i20-uk",
    "Dishwasher displays error code i20, beeps twice, not draining",
    "Zanussi UK Support",
    "https://support.zanussi.co.uk/support-articles/article/dishwasher-displays-error-code-i20-c2-f2-or-al6-or-beeps-twice-not-draining",
    "Separate official Zanussi UK page verifies i20 as a drainage problem and lists user-level drainage checks.",
    "error_code",
  ),
  source(
    "electrolux-dishwasher-i30-uk",
    "Dishwasher displays error code i30",
    "Electrolux UK Support",
    "https://support.electrolux.co.uk/support-articles/article/dishwasher-displays-error-code-i30",
    "Official Electrolux UK page: i30 may indicate internal leakage/base water and anti-flood activation; close water tap and contact service.",
    "error_code",
  ),
  source(
    "zanussi-dishwasher-i30-uk",
    "Dishwasher displays error code i30",
    "Zanussi UK Support",
    "https://support.zanussi.co.uk/support-articles/article/dishwasher-displays-error-code-i30",
    "Separate official Zanussi UK page verifies i30 leak/base-water and anti-flood meaning, with water tap closure and authorised-service advice.",
    "error_code",
  ),
];
const electroluxZanussiDishwasherRefs = electroluxZanussiDishwasherSources.map((item) => item.id);

export const phase2EuDiagnosticTrees: readonly DiagnosticTree[] = [
  tree(
    {
      id: "miele-washer-f11-drainage",
      slug: "f11-drainage",
      brand: "miele",
      applianceType: "washer",
      errorCode: "F11",
      title: "Miele Washing Machine F11 — Restricted Drain",
      summary: "Miele UK identifies F11 as a restricted drain. Check only the visible hose route and use a pump-filter procedure only when the exact model manual authorizes it.",
      difficulty: "moderate",
      estimatedTimeMinutes: 20,
      safetyPrerequisites: [
        "Miele's support page is general guidance and does not name a washer series; check the exact model manual before filter access.",
        "Before any manual-authorized filter maintenance, disconnect the appliance from 230V mains, allow hot water to cool, and prepare for residual water.",
        "Do not open the chassis, work on wiring, force a locked door, or continue if water is leaking.",
      ],
      sources: mieleWasherSources,
      startNodeId: "sg-miele-f11",
      nodes: {
        "sg-miele-f11": safetyGate(
          "sg-miele-f11",
          "Safety and model-specific access",
          "F11 is a drainage fault, but filter access and maintenance instructions vary by model. Isolate mains power before any authorized filter maintenance. Miele warns residual water can be hot.",
          ["I have checked the exact model manual before any filter access", "I will not touch a locked door, hot water, wet electrics, internal wiring, or appliance panels"],
          "q-miele-f11-hose",
        ),
        "q-miele-f11-hose": question(
          "q-miele-f11-hose",
          "Check the visible drain-hose route",
          "Is the external drain hose visibly kinked, crushed, or routed above Miele's stated maximum delivery head?",
          ["Without moving the washer, inspect only the visible external drain hose for a kink or crushing.", "Check the hose-end height against the exact model installation manual. Miele's general F11 guidance states a maximum delivery head of 1 m; do not alter installed plumbing if the model manual differs.", "Do not disconnect the hose or pull out an integrated/stacked appliance."],
          [
            { label: "A visible kink or documented hose-height issue is present", nextNodeId: "r-miele-f11-hose" },
            { label: "No visible external hose issue is present", nextNodeId: "q-miele-f11-filter" },
          ],
          mieleWasherRefs,
        ),
        "q-miele-f11-filter": question(
          "q-miele-f11-filter",
          "Confirm filter access in the exact manual",
          "Does the manual for your exact washer model describe the drain filter as user-cleanable and provide a safe procedure?",
          ["Do not open a service flap based on a generic picture or another model's instructions.", "Before any manual-authorized filter work, isolate 230V mains at a dry, safely accessible plug/isolator and wait for hot water to cool.", "If access, power isolation, or the manual procedure is unclear, do not continue."],
          [
            { label: "Yes — exact-model instructions authorize user cleaning", nextNodeId: "r-miele-f11-filter" },
            { label: "No — instructions are absent, unclear, or access is unsafe", nextNodeId: "r-miele-f11-pro" },
          ],
          mieleWasherRefs,
        ),
        "r-miele-f11-hose": diy(
          "r-miele-f11-hose",
          "Correct only the visible hose-routing issue",
          "A visible external kink or a hose-height issue confirmed against the exact model manual may restrict drainage.",
          ["Gently remove pressure from a visible hose kink without disconnecting it.", "Only adjust hose routing if the exact model installation manual permits it; Miele's cited general maximum delivery head is 1 m.", "Stop if the hose is damaged, leaks, or F11 returns; arrange authorized service."],
          mieleWasherRefs,
          10,
        ),
        "r-miele-f11-filter": diy(
          "r-miele-f11-filter",
          "Follow the exact-model filter instructions",
          "Miele lists a blocked filter/pump among possible F11 causes. Filter access is not universal, so this terminal is available only after the exact model manual authorizes the procedure.",
          ["Keep the appliance disconnected from 230V mains and allow hot water to cool.", "Follow the exact model manual's drain-filter procedure only; use towels and a suitable container for residual water.", "Refit the filter exactly as instructed and check for leaks during normal operation. Stop and contact Miele if it leaks or F11 returns."],
          mieleWasherRefs,
          20,
        ),
        "r-miele-f11-pro": pro(
          "r-miele-f11-pro",
          "Drain fault needs model-specific service",
          "Filter access, internal pump diagnosis, and electrical work are model-specific and are not safe generic consumer steps.",
          "The visible hose check did not identify a supported cause, the manual does not authorize filter access, or F11 remains. Do not open the washer; contact Miele or qualified service.",
          ["Give the technician the complete model number and confirm F11 is displayed.", "Report the visible hose route and whether the exact manual authorizes filter cleaning.", "Mention any retained water, leakage, or hot-water concern without opening the appliance."],
          mieleWasherRefs,
        ),
      },
      faqs: [
        { question: "What does Miele washer F11 mean?", answer: "Miele UK says the washer drain is restricted. A kinked hose, excessive hose height, or a blocked filter/pump may be involved; the code alone does not identify a failed part." },
        { question: "Can I open the washer to reach the pump?", answer: "No. Use a filter procedure only if the exact model manual authorizes it and the appliance is isolated from 230V mains. Internal pump or wiring work requires service." },
      ],
    },
    ["drainage", "pump filter", "coin trap", "drain hose", "miele washer"],
  ),
  tree(
    {
      id: "beko-washer-e18-h7-model-check",
      slug: "e18-h7-model-check",
      brand: "beko",
      applianceType: "washer",
      errorCode: "E18 / H7",
      title: "Beko Washing Machine E18 / H7 — Verify the Exact Model",
      summary: "Two Beko manuals define E18 as a spin-cycle load-imbalance code only for their cited models. H7 was not verified in official Beko washer documentation; this tree does not treat E18/H7 as an inlet or drain fault.",
      difficulty: "easy",
      estimatedTimeMinutes: 10,
      safetyPrerequisites: [
        "The E18 guidance below is limited to Beko B5W5841AW and BMW89DB manuals; other models may use different code meanings.",
        "H7 has no verified meaning in the official sources cited here; do not use an assumed water-inlet or drainage procedure.",
        "Never force a locked door or reach into a moving drum.",
      ],
      sources: bekoWasherSources,
      startNodeId: "sg-beko-e18",
      nodes: {
        "sg-beko-e18": safetyGate(
          "sg-beko-e18",
          "Confirm model and exact code first",
          "Beko's cited manuals map E18 to imbalance for named washer models, not a water-inlet or drain fault. H7 remains unverified; do not infer its meaning.",
          ["I can read the full model number and the displayed code without moving or opening the washer", "I will not apply E18 guidance to H7 or to an unlisted model"],
          "q-beko-e18-scope",
        ),
        "q-beko-e18-scope": question(
          "q-beko-e18-scope",
          "Is this one of the documented E18 models?",
          "Does the appliance show exactly E18 and match model B5W5841AW or BMW89DB?",
          ["Read the rating label from an accessible location; do not pull out or dismantle the appliance.", "Confirm the display is E18, not H7 or another code.", "The cited E18 mapping applies only to the two listed model manuals."],
          [
            { label: "Yes — exact E18 and one of the two listed models", nextNodeId: "q-beko-e18-load" },
            { label: "No — H7, another model, or an uncertain code", nextNodeId: "r-beko-e18-scope" },
          ],
          bekoWasherRefs,
        ),
        "q-beko-e18-load": question(
          "q-beko-e18-load",
          "Check for an unbalanced laundry load",
          "After the washer stops and unlocks normally, is the load visibly uneven or too small for a spin cycle?",
          ["Let the cycle stop and wait for the door to unlock normally; never force the door.", "If it is safe to open, look for laundry bunched to one side or a single bulky item causing imbalance.", "Do not reach into a moving drum or open a service panel."],
          [
            { label: "Yes — the load is uneven or a bulky item is bunched", nextNodeId: "r-beko-e18-load" },
            { label: "No — the load is balanced or cannot be checked safely", nextNodeId: "r-beko-e18-pro" },
          ],
          bekoWasherRefs,
        ),
        "r-beko-e18-load": diy(
          "r-beko-e18-load",
          "Redistribute the laundry and retry spin",
          "For B5W5841AW and BMW89DB, Beko's manuals identify E18 as spin not initiated due to load imbalance and recommend redistributing laundry.",
          ["With the washer stopped and door unlocked normally, redistribute the items evenly; add laundry only as the exact model manual permits.", "Close the door normally and retry the spin cycle once.", "If E18 returns, stop and contact Beko service."],
          bekoWasherRefs,
          10,
        ),
        "r-beko-e18-scope": pro(
          "r-beko-e18-scope",
          "Code meaning needs exact-model confirmation",
          "The cited sources do not verify H7 and do not establish E18 behavior for other Beko models. Guessing could direct the user to the wrong repair.",
          "Do not perform inlet, drain, or internal checks based on an unsupported code mapping. Consult the exact model's official manual or Beko support; arrange service if the manual directs it or the fault persists.",
          ["Provide the complete model number and exact displayed code, including punctuation/case.", "State whether the manual contains that exact code and any model-specific consumer instructions.", "Do not assume H7 is interchangeable with E18."],
          bekoWasherRefs,
        ),
        "r-beko-e18-pro": pro(
          "r-beko-e18-pro",
          "Spin fault needs Beko support",
          "The load check did not identify an imbalance, or the washer cannot be safely opened after normal unlocking.",
          "Do not move into internal drain, inlet, motor, or electrical diagnosis. Contact Beko or qualified service using the exact model documentation.",
          ["Give the complete model and confirm E18 is displayed.", "Report the load size, whether items were bunched, and whether the door unlocked normally.", "Do not report H7 as equivalent unless the exact model manual confirms that mapping."],
          bekoWasherRefs,
        ),
      },
      faqs: [
        { question: "Does Beko E18 mean a drain or water-inlet fault?", answer: "Not in the two official Beko manuals cited here. They define E18 as a spin cycle not initiated due to load imbalance for B5W5841AW and BMW89DB." },
        { question: "What does Beko washer H7 mean?", answer: "The official Beko UK/EU washer sources inspected for this tree did not verify H7. Check the exact model's Beko manual; FaultFlow does not assign H7 a guessed meaning." },
      ],
    },
    ["load imbalance", "spin cycle", "h7 unverified", "beko washer"],
  ),
  tree(
    {
      id: "electrolux-aeg-washer-e20-drainage",
      slug: "e20-drainage",
      brand: "electrolux",
      brandAliases: ["aeg"],
      applianceType: "washer",
      errorCode: "E20",
      title: "Electrolux / AEG Washing Machine E20 — Drainage",
      summary: "Separate Electrolux UK and AEG UK support pages identify E20 as a failure to drain within the expected time. Limit checks to visible external drainage and filter access authorized by the exact model manual.",
      difficulty: "moderate",
      estimatedTimeMinutes: 25,
      safetyPrerequisites: [
        "Check the exact model manual for drain-hose limits and whether the pump filter is user-cleanable.",
        "Before any manual-authorized filter work, disconnect from 230V mains at a dry, safely accessible point and let hot water cool.",
        "Do not remove a plinth, open the chassis, move an integrated appliance, or touch wiring.",
      ],
      sources: electroluxAegSources,
      startNodeId: "sg-e20",
      nodes: {
        "sg-e20": safetyGate(
          "sg-e20",
          "Safety and model-specific access",
          "E20 identifies a drainage problem but not a failed part. Hose limits and filter access vary by model; internal pump or electrical work is not a consumer step.",
          ["I have the exact model manual for hose limits and filter access", "I will isolate 230V mains before any manual-authorized filter maintenance", "I will not pull out an integrated/stacked appliance or open a panel"],
          "q-e20-external-drain",
        ),
        "q-e20-external-drain": question(
          "q-e20-external-drain",
          "Inspect the visible drain path",
          "Is there a visible external hose kink or an accessible sink/drain connection that is clearly blocked?",
          ["Without moving the washer, inspect visible external hose sections for a sharp kink or crushing.", "Check whether an accessible sink or household drain is flowing normally.", "Use the exact model installation manual for hose insertion and outlet height; do not apply generic height limits if the manual differs."],
          [
            { label: "Yes — a visible external kink or accessible drain blockage is present", nextNodeId: "r-e20-external" },
            { label: "No — the visible external drain path appears clear", nextNodeId: "q-e20-filter" },
          ],
          electroluxAegRefs,
        ),
        "q-e20-filter": question(
          "q-e20-filter",
          "Check whether the exact model authorizes filter cleaning",
          "Does the exact model manual describe an accessible pump filter and provide a user-cleaning procedure?",
          ["Do not remove a plinth or open the cabinet to search for a filter.", "If the manual authorizes filter cleaning, disconnect from 230V mains and let retained water cool before following it.", "If instructions are unclear or access is unsafe, stop."],
          [
            { label: "Yes — user filter and exact-model procedure are confirmed", nextNodeId: "r-e20-filter" },
            { label: "No — no authorized access or the code persists", nextNodeId: "r-e20-pro" },
          ],
          electroluxAegRefs,
        ),
        "r-e20-external": diy(
          "r-e20-external",
          "Correct the visible external drainage issue",
          "A visible kink or an accessible blocked household drain can restrict discharge; the code does not establish a failed pump.",
          ["Gently restore the visible hose to the exact model's specified routing without disconnecting it.", "Clear only an accessible household drain obstruction that can be removed without plumbing disassembly.", "Observe the next normal drain cycle from outside. If E20 returns, stop and arrange service."],
          electroluxAegRefs,
          10,
        ),
        "r-e20-filter": diy(
          "r-e20-filter",
          "Follow the model-approved filter procedure",
          "Electrolux and AEG describe filter checks, but the exact filter location and user access depend on model.",
          ["Keep the washer disconnected from 230V mains and allow water to cool.", "Follow only the exact model manual's user-cleaning steps and prepare for residual water.", "Refit parts as the manual specifies, check externally for leaks, and stop if E20 persists."],
          electroluxAegRefs,
          20,
        ),
        "r-e20-pro": pro(
          "r-e20-pro",
          "Drainage fault needs qualified service",
          "The visible path is clear, the filter is not user-accessible, or the fault persists; internal pump, pressure-system or electrical tests are outside consumer scope.",
          "Do not open the cabinet or remove an integrated plinth. Arrange Electrolux/AEG or qualified appliance service.",
          ["Give the full model number and exact E20 display.", "Report the visible hose/drain observations and whether the manual authorized filter cleaning.", "Mention retained water, leaks, unusual pump noise, or repeated code occurrence."],
          electroluxAegRefs,
        ),
      },
      faqs: [
        { question: "What does Electrolux or AEG washer E20 mean?", answer: "Separate UK support pages from both brands describe E20 as a failure to drain water within the expected time. The code does not identify a specific failed component." },
        { question: "Can I clean the pump filter?", answer: "Only if the exact model manual identifies a user-accessible filter and gives the procedure. Disconnect 230V mains and allow water to cool first; otherwise use service." },
      ],
    },
    ["drainage fault", "coin trap", "pump filter", "drain hose", "electrolux washer", "aeg washer"],
  ),
  tree(
    {
      id: "hotpoint-indesit-washer-f05-drainage",
      slug: "f05-drainage",
      brand: "hotpoint",
      brandAliases: ["indesit"],
      applianceType: "washer",
      errorCode: "F05",
      title: "Hotpoint / Indesit Washing Machine F05 — Drain or Pump Issue",
      summary: "Both brands' UK code guides define F05 as a waste-pipe blockage or pump issue. Check only visible hose/accessible household drainage, and use a filter only when the exact model handbook permits it.",
      difficulty: "moderate",
      estimatedTimeMinutes: 20,
      safetyPrerequisites: [
        "Do not force a washer door that remains locked or open the appliance cabinet.",
        "Filter presence and access vary; follow only the exact model handbook and isolate power as it directs.",
        "Stop if water is leaking, hot, or near electrical parts; internal pump and wiring work require service.",
      ],
      sources: hotpointIndesitSources,
      startNodeId: "sg-f05",
      nodes: {
        "sg-f05": safetyGate(
          "sg-f05",
          "Safety and model-specific filter access",
          "F05 may reflect a waste blockage or pump issue. Do not force a locked door or access internal pump parts; follow the exact handbook for any user filter check.",
          ["I will not force the door or open a panel", "I will inspect only visible external drainage", "I will use a filter procedure only if my exact model handbook authorizes it"],
          "q-f05-external",
        ),
        "q-f05-external": question(
          "q-f05-external",
          "Check visible hose and household drain conditions",
          "Is the visible waste hose kinked or is the accessible household drain visibly blocked?",
          ["Check only the exposed drain hose for kinks, crushing, or a visible obstruction.", "If the washer drains to an accessible sink waste, look for an obvious blockage without dismantling plumbing.", "Consult the exact model handbook for hose position. Do not pull out a stacked or built-in appliance."],
          [
            { label: "Yes — a visible hose or accessible drain issue is present", nextNodeId: "r-f05-external" },
            { label: "No — no safe external issue is visible", nextNodeId: "q-f05-filter" },
          ],
          hotpointIndesitRefs,
        ),
        "q-f05-filter": question(
          "q-f05-filter",
          "Check the exact handbook before a filter check",
          "Does your exact model handbook confirm a user-accessible pump filter and provide a safe procedure?",
          ["Do not assume all Hotpoint or Indesit models have an accessible filter.", "Do not open a service panel or begin a filter procedure from a generic guide.", "If the handbook is unavailable, unclear, or the fault persists, arrange service."],
          [
            { label: "Yes — the handbook authorizes the user filter check", nextNodeId: "r-f05-filter" },
            { label: "No — access is unclear or the fault remains", nextNodeId: "r-f05-pro" },
          ],
          hotpointIndesitRefs,
        ),
        "r-f05-external": diy(
          "r-f05-external",
          "Correct only the visible drain-path issue",
          "The brand sources support checking visible hose routing and accessible household drainage; they do not establish that the pump has failed.",
          ["Gently relieve a visible hose kink without disconnecting the hose or moving the washer.", "Clear only a plainly visible obstruction at an accessible household drain without plumbing disassembly.", "Observe one normal drain cycle. If F05 persists, stop and arrange service."],
          hotpointIndesitRefs,
          10,
        ),
        "r-f05-filter": diy(
          "r-f05-filter",
          "Follow the exact-model filter instructions",
          "The manufacturers qualify filter checks by model. This guide does not supply a generic drain-down or filter-opening procedure.",
          ["Isolate power and manage residual water exactly as the model handbook directs.", "Use only the handbook's stated user-accessible filter procedure; do not reach into the pump or use tools to remove an unfamiliar cover.", "Stop if the filter is stuck, water is hot, leakage appears, or F05 returns."],
          hotpointIndesitRefs,
          20,
        ),
        "r-f05-pro": pro(
          "r-f05-pro",
          "F05 needs model-specific diagnosis",
          "The code may involve a pump issue, and no safe external cause or authorized filter procedure has been established.",
          "Stop the cycle and contact Hotpoint/Indesit or qualified service; do not open the cabinet or test internal components.",
          ["Provide the full model and exact F05 display.", "Report whether water remains in the drum and the visible hose/household-drain observations.", "State whether the exact handbook provides a user-accessible filter procedure."],
          hotpointIndesitRefs,
        ),
      },
      faqs: [
        { question: "What does Hotpoint or Indesit F05 mean?", answer: "Both official UK code guides describe F05 as a waste-pipe blockage or pump issue. It does not prove which cause is present." },
        { question: "Can I open the pump or force the door?", answer: "No. Do not force a locked door or access internal pump/wiring. Use a filter only if the exact model handbook authorizes it." },
      ],
    },
    ["waste pipe", "pump issue", "drain blockage", "hotpoint washer", "indesit washer"],
  ),
  tree(
    {
      id: "bosch-siemens-dishwasher-e24-e25-drainage",
      slug: "e24-e25-drainage",
      brand: "bosch",
      brandAliases: ["siemens"],
      applianceType: "dishwasher",
      errorCode: "E24 / E25",
      title: "Bosch / Siemens Dishwasher E24 / E25 — Drain Path",
      summary: "Manufacturer-hosted manuals define E24 as a blocked or kinked waste-water hose and E25 as a blocked pump or unlocked cover. Keep pump-cover checks strictly within the exact model's user manual.",
      difficulty: "moderate",
      estimatedTimeMinutes: 20,
      safetyPrerequisites: [
        "E24 and E25 are distinct code meanings; verify the exact code and model-specific manual.",
        "Before any exact-manual-authorized pump-cover work, isolate 230V mains at a dry, safely accessible point.",
        "Do not reach into a pump; glass fragments and model-specific access may create injury risk. Do not open panels or touch wiring.",
      ],
      sources: boschSiemensSources,
      startNodeId: "sg-e24-e25",
      nodes: {
        "sg-e24-e25": safetyGate(
          "sg-e24-e25",
          "Model manual and mains safety",
          "Bosch and Siemens manuals distinguish E24 hose blockage/kink from E25 pump/cover obstruction. Exact instructions vary by appliance model; do not use a generic pump-cover procedure.",
          ["I have matched the brand, exact model and exact displayed code to its manual", "I will not reach into a pump or handle glass fragments", "I will isolate 230V mains before any manual-authorized user maintenance"],
          "q-e24-e25-code",
        ),
        "q-e24-e25-code": question(
          "q-e24-e25-code",
          "Confirm the displayed code",
          "Does the appliance display exactly E24 or exactly E25?",
          ["Read the full code from the display without opening or moving the dishwasher.", "Match the exact appliance model to its manual; the cited generic manuals may not cover every generation."],
          [
            { label: "E24 — hose blockage or kink branch", nextNodeId: "q-e24-hose" },
            { label: "E25 — pump/cover branch", nextNodeId: "q-e25-cover" },
            { label: "Another code or the model/manual is uncertain", nextNodeId: "r-e24-e25-pro" },
          ],
          boschSiemensRefs,
        ),
        "q-e24-hose": question(
          "q-e24-hose",
          "Visually inspect only the external waste hose",
          "Is an accessible external waste-water hose visibly kinked, crushed, or twisted?",
          ["Check only hose sections visible without moving the dishwasher or disconnecting plumbing.", "If it is integrated or inaccessible, stop rather than pulling the appliance out.", "Do not open the appliance or inspect internal pump parts."],
          [
            { label: "Yes — a visible external hose kink is present", nextNodeId: "r-e24-hose" },
            { label: "No — the visible hose looks clear or cannot be reached safely", nextNodeId: "r-e24-e25-pro" },
          ],
          boschSiemensRefs,
        ),
        "q-e25-cover": question(
          "q-e25-cover",
          "Check the exact manual before pump-cover access",
          "Does the exact model manual explicitly authorize user access to its filter/pump cover and give a safe procedure?",
          ["Do not infer pump-cover access from another Bosch/Siemens model or the generic support page.", "Check for any manual warnings about residual water or glass fragments.", "If access, safe power isolation, or the instructions are unclear, do not proceed."],
          [
            { label: "Yes — exact-model manual authorizes a user procedure", nextNodeId: "r-e25-cover" },
            { label: "No — procedure is absent, unclear, or unsafe", nextNodeId: "r-e24-e25-pro" },
          ],
          boschSiemensRefs,
        ),
        "r-e24-hose": diy(
          "r-e24-hose",
          "Correct the visible hose route only",
          "The cited manuals associate E24 with a blocked or kinked waste-water hose; they do not establish an internal pump fault from E24 alone.",
          ["Gently restore the visible hose to the route specified by the exact installation manual without disconnecting it.", "Run no test if water is leaking or the hose appears damaged.", "If the code remains, stop and contact Bosch/Siemens service."],
          boschSiemensRefs,
          10,
        ),
        "r-e25-cover": diy(
          "r-e25-cover",
          "Use only the exact-manual pump-cover procedure",
          "E25 may indicate a blocked pump or a pump cover that is not locked. The user-cleaning procedure and access vary by model.",
          ["Disconnect from 230V mains at a dry, safely accessible point and follow the exact model manual step by step.", "Do not insert fingers/tools into the pump or handle visible glass; stop if the cover is stuck or instructions differ.", "Refit only as the exact manual specifies and stop if E25 returns."],
          boschSiemensRefs,
          15,
        ),
        "r-e24-e25-pro": pro(
          "r-e24-e25-pro",
          "Drain fault requires model-specific service",
          "The model-specific procedure is not confirmed, the external hose is inaccessible, or the code persists; internal pump access can expose sharp fragments and mains hazards.",
          "Do not move the dishwasher, open the base, or test internal components. Contact Bosch/Siemens authorized service.",
          ["Provide the full model/E-Nr and exact E24/E25 display.", "Report only visible external hose conditions and whether the manual authorizes user pump-cover access.", "Mention retained water or leakage without touching wet electrical components."],
          boschSiemensRefs,
        ),
      },
      faqs: [
        { question: "What is the difference between E24 and E25?", answer: "In the cited Bosch and Siemens manuals, E24 points to a blocked or kinked waste-water hose. E25 points to a blocked waste-water pump or pump cover not locked in place." },
        { question: "Can I remove the pump cover?", answer: "Only when the exact appliance manual explicitly describes a user procedure and power can be safely isolated. Otherwise contact authorized service." },
      ],
    },
    ["dishwasher not draining", "waste hose", "pump cover", "bosch dishwasher", "siemens dishwasher"],
  ),
  tree(
    {
      id: "miele-dishwasher-f70-waterproof",
      slug: "f70-waterproof-system",
      brand: "miele",
      applianceType: "dishwasher",
      errorCode: "F70",
      title: "Miele Dishwasher F70 — Waterproof System Hard-Stop",
      summary: "Miele identifies F70 as activation of the Waterproof system. This is an isolation-and-authorized-service endpoint only; the cited sources do not establish the underlying cause or authorize DIY leak repair.",
      difficulty: "easy",
      estimatedTimeMinutes: 5,
      safetyPrerequisites: [
        "Stop using the dishwasher. Do not run or restart a cycle while F70 is active.",
        "Close the water stopcock only if it is safely accessible without moving the dishwasher.",
        "Disconnect 230V mains only from a dry, safely accessible plug/isolator; never approach wet electrical equipment.",
        "Do not tip the unit, open the base, bypass protection, or attempt internal repair.",
      ],
      sources: mieleDishwasherSources,
      startNodeId: "sg-miele-f70",
      nodes: {
        "sg-miele-f70": safetyGate(
          "sg-miele-f70",
          "F70 safety hard-stop",
          "F70 means the Miele Waterproof system has activated. Water and 230V mains may be present together; do not approach wet electrical parts, tip the appliance, open its base, or bypass protection.",
          ["The dishwasher will remain out of use", "I will not touch a wet plug, socket, or appliance", "I will not move, tip, open, or reset the dishwasher"],
          "q-miele-f70-isolation",
        ),
        "q-miele-f70-isolation": question(
          "q-miele-f70-isolation",
          "Can water and power be isolated safely from a dry location?",
          "Can you reach the water stopcock and a dry, safe 230V isolator without approaching water or moving the dishwasher?",
          ["Look from a safe, dry location only; do not inspect beneath or behind the appliance.", "If the route or isolator is wet, stop and do not touch it.", "Do not restart the appliance to test whether the warning clears."],
          [
            { label: "Yes — the stopcock and dry isolator are safely accessible", nextNodeId: "r-miele-f70-isolated" },
            { label: "No — either control is wet, blocked, or unsafe to reach", nextNodeId: "r-miele-f70-unsafe" },
          ],
          mieleDishwasherRefs,
        ),
        "r-miele-f70-isolated": pro(
          "r-miele-f70-isolated",
          "Keep isolated and contact Miele service",
          "The Waterproof system is a protective fault state. Miele directs users to close the stopcock, switch off/disconnect safely, and contact service.",
          "Close the water stopcock and isolate 230V power only from the dry, accessible controls confirmed above. Keep the dishwasher out of use and arrange Miele/authorized service. No DIY leak-source or basepan checks are supported here.",
          ["Give the exact dishwasher model and report F70.", "State whether the water stopcock and electrical isolator were safely closed.", "Describe any visible leak from a safe distance; do not move or open the machine."],
          mieleDishwasherRefs,
        ),
        "r-miele-f70-unsafe": pro(
          "r-miele-f70-unsafe",
          "Do not approach — arrange safe isolation and service",
          "Water is near, or access to, an electrical control. Touching wet electrical equipment could cause shock.",
          "Do not touch the appliance, plug, socket, or wet area. Keep others away and contact Miele/authorized service for safe isolation. Do not move, tip, open, or restart the dishwasher.",
          ["Report F70 and that the isolators are not safely accessible.", "Mention water near electrical equipment without approaching it.", "Request authorized leak-protection diagnosis."],
          mieleDishwasherRefs,
        ),
      },
      faqs: [
        { question: "What does Miele dishwasher F70 mean?", answer: "Miele identifies F70 as activation of the Waterproof system. The inspected sources do not identify the underlying cause or prove that a particular appliance has water in its base." },
        { question: "Can I tip the dishwasher or dry the base?", answer: "No. Keep the dishwasher isolated and contact Miele or authorized service. Do not open the base or bypass the Waterproof system." },
      ],
    },
    ["waterproof system", "leak protection", "base water", "miele dishwasher"],
  ),
  tree(
    {
      id: "beko-dishwasher-e01-overflow",
      slug: "e01-overflow-hard-stop",
      brand: "beko",
      applianceType: "dishwasher",
      errorCode: "E01",
      title: "Beko Dishwasher E01 — Overflow / Chassis-Water Hard-Stop",
      summary: "Beko's manuals show E01 behavior varies by model but can indicate overflow or water in the chassis. Stop use, isolate only from a dry and safe point, and contact authorized service; no E01-specific DIY leak repair is supported.",
      difficulty: "easy",
      estimatedTimeMinutes: 5,
      safetyPrerequisites: [
        "E01 wording and behavior vary by model; the cited Beko manuals cover GNFP3441, BDIS16030, and BDIN37550WP only.",
        "Stop the cycle and keep the dishwasher out of use. Do not pull it out or inspect under the base.",
        "If water is near electrical equipment, do not touch the appliance or isolator; arrange safe isolation and authorized service.",
      ],
      sources: bekoDishwasherSources,
      startNodeId: "sg-beko-e01",
      nodes: {
        "sg-beko-e01": safetyGate(
          "sg-beko-e01",
          "E01 overflow safety hard-stop",
          "The cited Beko models describe overflow/chassis-water conditions. Water can contact 230V electrical components; do not move, tip, open, reset, or continue operating the appliance.",
          ["I will stop use and will not restart a cycle", "I will not move, tip, open, or bypass the dishwasher", "I will not touch wet electrical equipment"],
          "q-beko-e01-model",
        ),
        "q-beko-e01-model": question(
          "q-beko-e01-model",
          "Confirm the exact model scope",
          "Does the rating label identify GNFP3441, BDIS16030, or BDIN37550WP, the models covered by the cited E01 descriptions?",
          ["Read the model label only from a normally accessible dry location; do not move or open the appliance.", "If the model is different, do not assume its E01 meaning matches these manuals."],
          [
            { label: "Yes — GNFP3441, BDIS16030, or BDIN37550WP", nextNodeId: "q-beko-e01-water" },
            { label: "No — another model or the model is uncertain", nextNodeId: "r-beko-e01-scope" },
          ],
          bekoDishwasherRefs,
        ),
        "q-beko-e01-water": question(
          "q-beko-e01-water",
          "Is water visible near the appliance or electrics?",
          "From a safe distance, can you see water on the floor, under the dishwasher, or near a plug/isolator?",
          ["Do not crouch under, move, or touch the dishwasher to look for water.", "Do not approach or touch a wet plug, socket, appliance, or isolator.", "If water is near electrical equipment, leave the area and arrange safe isolation."],
          [
            { label: "Yes — water is visible or may be near electrics", nextNodeId: "r-beko-e01-wet" },
            { label: "No — no water is visible from a safe position", nextNodeId: "q-beko-e01-isolate" },
          ],
          bekoDishwasherRefs,
        ),
        "q-beko-e01-isolate": question(
          "q-beko-e01-isolate",
          "Can power and water be isolated safely?",
          "Can you close the water tap and isolate 230V mains from dry, accessible controls without moving the dishwasher?",
          ["Only use a dry, reachable water stopcock and electrical isolator.", "If anything is wet or access is uncertain, do not touch it.", "The Beko manuals direct persistent E01 conditions to authorized service; they do not support a generic hose/filter repair here."],
          [
            { label: "Yes — both controls are dry and safely accessible", nextNodeId: "r-beko-e01-isolated" },
            { label: "No — one control is wet, blocked, or unsafe", nextNodeId: "r-beko-e01-wet" },
          ],
          bekoDishwasherRefs,
        ),
        "r-beko-e01-isolated": pro(
          "r-beko-e01-isolated",
          "Keep isolated and contact Beko authorized service",
          "E01 is an overflow/chassis-water warning in the cited model manuals; the source directs persistent faults to service.",
          "Close the water supply and isolate mains only if both are dry and safely accessible. Keep the dishwasher out of use and contact Beko/authorized service. Do not attempt a filter, hose, basepan, or sensor repair for active E01.",
          ["Give the full model and confirm E01 remains displayed.", "Report whether the tap and dry 230V isolator were safely closed.", "Describe any visible water without moving or opening the appliance."],
          bekoDishwasherRefs,
        ),
        "r-beko-e01-wet": pro(
          "r-beko-e01-wet",
          "Do not approach wet electrical equipment",
          "Water may be near the dishwasher's 230V electrical parts or controls; do not touch wet equipment or attempt to isolate it at the appliance.",
          "Keep people away, do not move or restart the dishwasher, and contact Beko/authorized service or a qualified professional to arrange safe isolation.",
          ["Report the exact model and E01 display.", "State that water may be near electrical equipment and that appliance-level isolation was unsafe.", "Do not approach the appliance to collect further evidence."],
          bekoDishwasherRefs,
        ),
        "r-beko-e01-scope": pro(
          "r-beko-e01-scope",
          "E01 meaning needs the exact model manual",
          "Beko states that fault codes can vary by model; the cited E01 descriptions are limited to GNFP3441, BDIS16030, and BDIN37550WP.",
          "Keep the appliance out of use and consult Beko with the exact model. If E01 persists, arrange authorized service; do not use another model's code meaning as a repair guide.",
          ["Provide the complete model number and exact E01 display.", "Report whether the appliance has stopped or is still attempting to discharge water.", "Do not open or tip the dishwasher."],
          bekoDishwasherRefs,
        ),
      },
      faqs: [
        { question: "Does Beko E01 always mean the same thing?", answer: "No. The GNFP3441 manual describes excess water/leak and overflow behavior; BDIS16030 calls it a chassis water-filling fault and warns codes vary by model; BDIN37550WP also documents a chassis water-filling fault and water-supply interruption." },
        { question: "Should I check the drain hose or clean the filter?", answer: "The inspected Beko material does not authorize those steps as an E01 repair. Keep the dishwasher out of use, isolate only if safe, and contact authorized service." },
      ],
    },
    ["overflow", "chassis water", "anti flood", "beko dishwasher"],
  ),
  tree(
    {
      id: "electrolux-zanussi-dishwasher-i20-i30-triage",
      slug: "i20-i30-drain-or-leak",
      brand: "electrolux",
      brandAliases: ["zanussi"],
      applianceType: "dishwasher",
      errorCode: "i20 / i30",
      title: "Electrolux / Zanussi Dishwasher i20 / i30 — Drain or Anti-Flood Triage",
      summary: "Both brands' UK support pages identify i20 as a drainage problem and i30 as a possible leak/base-water anti-flood state. Follow external drain checks only for i20; i30 goes to isolation and authorized service.",
      difficulty: "moderate",
      estimatedTimeMinutes: 20,
      safetyPrerequisites: [
        "Confirm the exact displayed code before any check: i20 and i30 have different meanings in the cited brand guidance.",
        "For i30, stop use and do not restart. Close water and isolate 230V mains only from dry, safely accessible controls.",
        "Do not move an integrated dishwasher, open its base, bypass a sensor, or touch wet electrical parts.",
      ],
      sources: electroluxZanussiDishwasherSources,
      startNodeId: "sg-i20-i30",
      nodes: {
        "sg-i20-i30": safetyGate(
          "sg-i20-i30",
          "Code-specific safety first",
          "i20 is a drainage warning; i30 may indicate leakage and anti-flood activation. Do not apply drain-clearing steps to i30 or restart an anti-flood appliance.",
          ["I have confirmed whether the display is i20 or i30", "I will keep i30 appliances out of use", "I will not move or open an integrated appliance"],
          "q-i20-i30-code",
        ),
        "q-i20-i30-code": question(
          "q-i20-i30-code",
          "Which code is displayed?",
          "Does your Electrolux or Zanussi dishwasher display exactly i20 or exactly i30?",
          ["Read the display from outside the appliance without moving or opening it.", "The brands' separate UK support pages map i20 to drainage and i30 to a possible leak/anti-flood condition."],
          [
            { label: "i20 — drainage problem", nextNodeId: "q-i20-drain" },
            { label: "i30 — possible leak/anti-flood state", nextNodeId: "q-i30-water" },
            { label: "Another code or uncertain display", nextNodeId: "r-i20-i30-scope" },
          ],
          electroluxZanussiDishwasherRefs,
        ),
        "q-i20-drain": question(
          "q-i20-drain",
          "Check the accessible external drain path",
          "Is there a visible external drain-hose kink, accessible sink-spigot blockage, or a user-cleanable filter procedure in the exact model manual?",
          ["Check only an accessible sink connection and visible external hose; do not move an integrated dishwasher or dismantle plumbing.", "Clean the interior filter only if the exact model manual identifies it as user-cleanable.", "Stop if water is leaking, the hose is damaged, or access is unclear."],
          [
            { label: "Yes — a safe, visible drain issue or manual-approved filter check is identified", nextNodeId: "r-i20-diy" },
            { label: "No — the path is clear or access is unsafe/unclear", nextNodeId: "r-i20-pro" },
          ],
          electroluxZanussiDishwasherRefs,
        ),
        "q-i30-water": question(
          "q-i30-water",
          "Can the water supply be stopped safely?",
          "From a dry, safe location, can you close the dishwasher water tap without moving the appliance or approaching wet electrics?",
          ["Look for water only from a safe distance; do not reach under or behind the dishwasher.", "Close the water tap only if it is dry and safely accessible.", "If water is near a plug or isolator, do not touch it; arrange safe isolation."],
          [
            { label: "Yes — water can be stopped safely", nextNodeId: "r-i30-isolated" },
            { label: "No — water control is unsafe or inaccessible", nextNodeId: "r-i30-wet" },
          ],
          electroluxZanussiDishwasherRefs,
        ),
        "r-i20-diy": diy(
          "r-i20-diy",
          "Correct only the accessible i20 drainage issue",
          "The official i20 guidance lists drain-path issues. It does not prove that a pump or other component has failed.",
          ["Correct a visible external hose kink without disconnecting or moving the dishwasher.", "Clear only a plainly accessible sink-spigot blockage without plumbing disassembly.", "Clean a filter only using the exact manual's user-cleaning procedure. If i20 remains, stop and arrange service."],
          electroluxZanussiDishwasherRefs,
          15,
        ),
        "r-i20-pro": pro(
          "r-i20-pro",
          "i20 drainage fault needs service",
          "No supported external cause was found or safe access is not available; internal pump work is outside the consumer scope.",
          "Stop using the dishwasher and contact Electrolux/Zanussi authorized service if i20 remains. Do not open the base or disconnect inaccessible plumbing.",
          ["Provide the full model and confirm i20.", "Report accessible hose, sink-spigot, and exact-manual filter observations.", "Mention any leak or unusual pump noise without moving the appliance."],
          electroluxZanussiDishwasherRefs,
        ),
        "r-i30-isolated": pro(
          "r-i30-isolated",
          "Keep i30 isolated and contact authorized service",
          "i30 may indicate internal leakage and anti-flood activation. A consumer cannot safely diagnose a base leak from outside.",
          "Stop use, close the water tap, and isolate 230V mains only from a dry, safely accessible point. Keep the dishwasher off and arrange authorized service; do not restart after an overnight wait.",
          ["Give the model and exact i30 code.", "Report whether the water tap and dry isolator were safely closed.", "Describe visible water from a safe distance; do not tip or open the dishwasher."],
          electroluxZanussiDishwasherRefs,
        ),
        "r-i30-wet": pro(
          "r-i30-wet",
          "Do not approach — arrange safe isolation and service",
          "The water tap is unsafe to reach or water may be close to mains electricity; touching wet electrical equipment risks shock.",
          "Keep people away, do not touch the appliance or any wet plug/isolator, and contact authorized service to arrange safe isolation. Do not restart or move the machine.",
          ["Provide the full model and exact i30 code.", "Report that water controls/electrical isolation were not safely accessible.", "Mention visible water only if seen from a safe distance."],
          electroluxZanussiDishwasherRefs,
        ),
        "r-i20-i30-scope": pro(
          "r-i20-i30-scope",
          "Stop and confirm the exact code with the manufacturer",
          "The cited source-supported branches apply only to i20 and i30; another or uncertain code has not been interpreted here.",
          "Do not use drain-clearing steps for an unknown code. Keep the appliance off if leakage is suspected and consult the exact model manual or authorized service.",
          ["Provide the exact model and display text/photo.", "State whether water is visible from a safe distance.", "Do not open, move, or restart the appliance."],
          electroluxZanussiDishwasherRefs,
        ),
      },
      faqs: [
        { question: "What is the difference between i20 and i30?", answer: "The cited Electrolux and Zanussi UK pages identify i20 as a drainage problem. Their i30 pages describe a possible leak with water in the base and anti-flood activation." },
        { question: "Can I restart a dishwasher showing i30?", answer: "No. This tree treats i30 as a Pro Hard-Stop: keep the unit out of use, isolate power/water only if safe, and arrange authorized service." },
      ],
    },
    ["drain blockage", "anti flood", "leak detected", "electrolux dishwasher", "zanussi dishwasher"],
  ),
];
