import type {
  ApplianceType,
  DiagnosticNode,
  DiagnosticTree,
  QuestionNode,
  ResolutionDiyNode,
  ResolutionProNode,
  SafetyGateNode,
  SourceReference,
} from "@/types/diagnostic";

interface SourceInput {
  id: string;
  title: string;
  publisher: string;
  url: string;
  scope: SourceReference["scope"];
  documentRef: string;
}

interface TreeInput {
  id: string;
  slug: string;
  brand: string;
  brandAliases?: string[];
  applianceType: ApplianceType;
  errorCode?: string;
  title: string;
  summary: string;
  symptomKeywords: string[];
  difficulty: DiagnosticTree["difficulty"];
  estimatedTimeMinutes: number;
  safetyPrerequisites: string[];
  sources: SourceReference[];
  compatibleModelPrefixes?: DiagnosticTree["compatibleModelPrefixes"];
  nodes: Record<string, DiagnosticNode>;
  startNodeId?: string;
  faqs: DiagnosticTree["faqs"];
}

const cost = {
  diy: { USD: { min: 0, max: 25 }, GBP: { min: 0, max: 20 } },
  pro: { USD: { min: 120, max: 450 }, GBP: { min: 95, max: 360 } },
};

function source(input: SourceInput): SourceReference {
  return {
    ...input,
    verificationStatus: "verified",
  };
}

function sourceIds(sources: readonly SourceReference[]): string[] {
  return sources.map((item) => item.id);
}

function gate(id: string, nextNodeId: string, warningSummary: string, checklist: string[]): SafetyGateNode {
  return {
    id,
    type: "safety_gate",
    title: "Safety and model-scope check",
    warningSummary,
    checklistItems: checklist.map((label, index) => ({
      id: `${id}-item-${index + 1}`,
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
  options: QuestionNode["options"],
  refs: string[],
  estimatedMinutes = 5,
): QuestionNode {
  return {
    id,
    type: "question",
    title,
    prompt,
    estimatedMinutes,
    toolsRequired: [],
    howToCheck,
    options,
    sourceRefIds: refs,
  };
}

function diy(
  id: string,
  title: string,
  summary: string,
  steps: string[],
  refs: string[],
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
    estimatedDiyCost: cost.diy,
    estimatedProCost: cost.pro,
    sourceRefIds: refs,
  };
}

function pro(
  id: string,
  title: string,
  hazardReason: string,
  summary: string,
  brief: string[],
  refs: string[],
): ResolutionProNode {
  return {
    id,
    type: "resolution_pro",
    title,
    certaintyLevel: "possible_cause",
    hazardReason,
    summary,
    whatToTellTechnician: brief,
    estimatedProCost: cost.pro,
    sourceRefIds: refs,
  };
}

function makeTree(input: TreeInput): DiagnosticTree {
  return {
    id: input.id,
    slug: input.slug,
    brand: input.brand,
    ...(input.brandAliases ? { brandAliases: input.brandAliases } : {}),
    applianceType: input.applianceType,
    ...(input.errorCode ? { errorCode: input.errorCode } : {}),
    symptomKeywords: input.symptomKeywords.map((keyword) => keyword.toLocaleLowerCase()),
    title: input.title,
    summary: input.summary,
    compatibleModelPrefixes: input.compatibleModelPrefixes ?? [],
    difficulty: input.difficulty,
    estimatedTimeMinutes: input.estimatedTimeMinutes,
    safetyPrerequisites: input.safetyPrerequisites,
    lastCheckedAt: "2026-12-05",
    verificationStatus: "needs_review",
    sources: input.sources,
    startNodeId: input.startNodeId ?? "sg-safety",
    nodes: input.nodes,
    faqs: input.faqs,
  };
}

const lgDryerSources = [
  source({
    id: "lg-dryer-flow-codes",
    title: "LG Dryer - Error Code List",
    publisher: "LG USA Support",
    url: "https://www.lg.com/us/support/help-library/lg-dryer-error-code-list--20152310891742",
    scope: "error_code",
    documentRef: "LG lists d75/d80/d90/d95 exhaust-duct alerts; it notes the gas-dryer d80 exception and does not enumerate every compatible model.",
  }),
  source({
    id: "lg-dryer-visible-exhaust-checks",
    title: "LG Dryer - Error Code List (New)",
    publisher: "LG USA Support",
    url: "https://www.lg.com/us/support/help-library/lg-dryer-error-code-list--20154710772482",
    scope: "diagnostic_procedure",
    documentRef: "Lint filter, accessible transition duct and exterior flapper checks; concealed vent cleaning is referred to a professional.",
  }),
  source({
    id: "lg-dryer-severe-duct-warning",
    title: "LG Dryer - Understanding d90 and d95 Error Codes",
    publisher: "LG USA Support",
    url: "https://www.lg.com/us/support/help-library/lg-dryer-understanding-d90-and-d95-error-codes--20150209089448",
    scope: "repair_guidance",
    documentRef: "LG warns not to use a dryer with severe d90/d95 restriction until the exhaust has been cleaned and repaired.",
  }),
  source({
    id: "lg-dryer-flowsense-model-example",
    title: "DLEX4000_ / DLGX4001_ — Dryer Specification Sheet",
    publisher: "LG USA Support Documents",
    url: "https://www.lg.com/us/support/products/documents/DLEX4000_%20DLGX4001_%20Spec%20Sheet.pdf",
    scope: "compatible_models",
    documentRef: "Confirms FlowSense duct-clogging and lint-filter indicators on the named DLEX4000_/DLGX4001_ series only; not a universal compatibility list.",
  }),
];
const lgDryerRefs = sourceIds(lgDryerSources);

const lgDryerTree = makeTree({
  id: "lg-dryer-flow-sense-restriction",
  slug: "flowsense-d80-d90-d95",
  brand: "lg",
  applianceType: "dryer",
  errorCode: "d80 / d90 / d95 (Flow Sense; model-dependent)",
  title: "LG Dryer d80 / d90 / d95 — Flow Sense Airflow Check",
  summary: "LG describes these alerts as exhaust-airflow restrictions, but its support articles do not list every compatible model. Confirm the exact model and display. d90/d95 or severe restriction means stop using the dryer until the exhaust is cleaned and repaired. A gas-dryer d80 may have a different cause; do not troubleshoot gas components.",
  symptomKeywords: ["LG dryer", "Flow Sense", "airflow restriction", "blocked exhaust", "long drying"],
  difficulty: "easy",
  estimatedTimeMinutes: 20,
  safetyPrerequisites: [
    "Confirm the full LG model number and that its manual supports the displayed d80/d90/d95 Flow Sense alert.",
    "For d90/d95 or visibly severe restriction, do not operate the dryer until the exhaust is professionally cleaned and repaired.",
    "On a gas dryer showing d80, stop and contact LG or qualified service; do not adjust gas fittings or burner components.",
    "Never open the dryer cabinet, touch internal wiring, bypass sensors, or service a gas or sealed heat-pump system.",
  ],
  sources: lgDryerSources,
  nodes: {
    "sg-safety": gate("sg-safety", "q-model-code", "These indicators are model-dependent. Do not use a severely restricted dryer; never open panels, bypass a sensor, or touch gas or internal electrical components.", [
      "I will confirm the exact model and displayed code before using this guide.",
      "I will stop if there is a gas smell, burning smell, damaged vent, or severe restriction.",
      "I will limit checks to the removable lint filter and visible external exhaust parts.",
    ]),
    "q-model-code": question("q-model-code", "Confirm the model and exact alert", "Does the exact LG model manual or support page confirm a Flow Sense d80, d90, or d95 alert on this dryer?", [
      "Read the model label without moving the dryer or opening a panel.",
      "Record the exact display and compare it with that model's manual; generic LG support articles do not establish universal model coverage.",
    ], [
      { label: "Yes — exact model and d80/d90/d95 alert are confirmed", nextNodeId: "q-gas-d80" },
      { label: "No or uncertain — the model or display is different", nextNodeId: "r-model-service" },
    ], lgDryerRefs),
    "q-gas-d80": question("q-gas-d80", "Check the gas-dryer d80 exception", "Is this a gas dryer displaying d80? LG notes that this can indicate a lack of gas supply, so gas diagnosis is not a DIY branch.", [
      "Use the model manual or rating label to identify whether the dryer is gas or electric; do not disconnect or move it to find out.",
    ], [
      { label: "Yes — gas dryer with d80", nextNodeId: "r-gas-service" },
      { label: "No — not a gas dryer with d80", nextNodeId: "q-severity" },
    ], lgDryerRefs),
    "q-severity": question("q-severity", "Check for a severe restriction", "Does the display show d90/d95, or is exhaust airflow severely blocked?", [
      "Read the display and check only for an obvious external warning or visible vent obstruction.",
      "Do not run a test cycle to measure airflow when the dryer reports d90/d95 or appears severely restricted.",
    ], [
      { label: "Yes — d90/d95 or severe restriction", nextNodeId: "r-severe-vent" },
      { label: "No — no severe alert or restriction is present", nextNodeId: "q-lint-filter" },
    ], lgDryerRefs),
    "q-lint-filter": question("q-lint-filter", "Inspect the removable lint filter", "With the dryer off and cool, is the user-removable lint filter visibly clogged?", [
      "Remove and clean only the filter described in the exact model manual.",
      "Allow a washed filter to dry fully before reinstalling it. Do not run the dryer without a required filter.",
    ], [
      { label: "Yes — the removable filter is clogged", nextNodeId: "r-clean-filter" },
      { label: "No — the filter is clear", nextNodeId: "q-visible-duct" },
    ], lgDryerRefs, 5),
    "q-visible-duct": question("q-visible-duct", "Check visible exhaust routing", "Can you see a crushed, sharply kinked, disconnected, or visibly lint-blocked section of the accessible transition duct or outside outlet, or does the exterior vent flapper fail to open fully?", [
      "Inspect only the visible duct and exterior outlet from a safe position; do not climb, insert tools, disconnect a hose, or pull a gas dryer forward.",
      "Only with no stop-use signs, observe the exterior flapper from a safe ground-level position during a normal cycle; do not touch it or reach into the outlet.",
      "If accessing the vent would require moving a heavy/stacked dryer or disturbing a gas connection, stop and arrange professional vent cleaning.",
    ], [
      { label: "Yes — a visible issue is safely reachable", nextNodeId: "r-correct-visible-duct" },
      { label: "No — no safe visible issue is found and the flapper opens normally", nextNodeId: "r-vent-service" },
    ], lgDryerRefs, 10),
    "r-clean-filter": diy("r-clean-filter", "Clean the user-accessible lint filter", "A clogged removable lint filter is a source-supported airflow check; this does not diagnose or repair any internal fault.", [
      "Clean the lint filter as the model manual directs and reinstall it only when dry.",
      "If d80/d90/d95 remains, stop and arrange professional vent cleaning; do not open the dryer.",
    ], lgDryerRefs, 5),
    "r-correct-visible-duct": diy("r-correct-visible-duct", "Correct only the visible external obstruction", "A visible accessible kink or exterior blockage can be corrected only without moving the dryer or opening the appliance.", [
      "Gently restore a visible duct section only when it is reachable without disconnecting it, moving the appliance, or disturbing a gas connection.",
      "Remove only loose debris plainly visible at the outside outlet; do not insert tools into the duct.",
      "Do not force a flapper that fails to open. If its movement remains restricted or restriction is concealed, stop using the dryer and arrange professional vent cleaning.",
    ], lgDryerRefs, 10),
    "r-model-service": pro("r-model-service", "Confirm the exact model before troubleshooting", "The generic LG article does not establish that every dryer has these indicators or that the same steps apply to every control panel.", "The alert or model is outside the verified scope of this tree. Use the exact model manual or contact LG support before acting.", [
      "Provide the full model number, region and exact display text.",
      "Report whether the dryer is gas or electric and whether any warning persists.",
    ], lgDryerRefs),
    "r-gas-service": pro("r-gas-service", "Stop — gas-dryer d80 needs qualified service", "LG notes d80 on a gas dryer may indicate lack of gas supply. Gas-line, valve, burner and combustion checks are not homeowner tasks.", "Do not adjust gas fittings or continue repeated dryer cycles. Contact LG or a qualified gas/appliance technician.", [
      "Report the full model, that it is a gas dryer, and the exact d80 display.",
      "Mention whether there is a gas odor; if so, leave the area and contact the gas supplier from outside without operating switches.",
    ], lgDryerRefs),
    "r-severe-vent": pro("r-severe-vent", "Stop use until the severe exhaust restriction is cleared", "LG warns not to use a dryer with severe d90/d95 exhaust restriction until the exhaust system is cleaned and repaired; restricted exhaust can create an unsafe condition.", "Keep the dryer off and arrange professional inspection/cleaning of the full exhaust path. Do not open the dryer or try to bypass Flow Sense.", [
      "Report the exact alert, model, and any visible duct/outlet condition.",
      "Ask for inspection of the full exhaust route, including concealed sections.",
    ], lgDryerRefs),
    "r-vent-service": pro("r-vent-service", "Professional vent inspection is needed", "A concealed or persistent exhaust restriction cannot be safely diagnosed from the visible consumer checks; internal dryer service is outside this tree.", "Arrange a qualified vent-cleaning service. If the alert persists after the exhaust is verified, contact LG appliance service.", [
      "Provide the full model and exact d80/d90/d95 display.",
      "Describe the lint-filter and visible transition-duct/outlet checks already completed.",
    ], lgDryerRefs),
  },
  faqs: [
    { question: "Do d80, d90, and d95 apply to every LG dryer?", answer: "No. LG's support articles do not enumerate every compatible model. Confirm that the exact model has the Flow Sense display and follow its manual." },
    { question: "Can I keep running the dryer with d90 or d95?", answer: "LG warns not to use the dryer with severe restriction until the exhaust has been cleaned and repaired. Keep it off and arrange professional vent cleaning." },
  ],
});

const whirlpoolMaytagDryerSources = [
  source({
    id: "whirlpool-dryer-af-guide",
    title: "AF or ‘Check Vent’ - Dryer - Product Help",
    publisher: "Whirlpool Product Help",
    url: "https://producthelp.whirlpool.com/Laundry/Dryers/Dryer/Error_Codes/AF_or_%22Check_Vent%22/AF_or_%22Check_Vent%22_-_Dryer",
    scope: "error_code",
    documentRef: "Defines AF as restricted airflow; Check Vent applies only to certain models and describes lint-screen, vent, exterior-hood and airflow checks.",
  }),
  source({
    id: "maytag-dryer-af-guide",
    title: "AF or ‘Check Vent’ - Dryer",
    publisher: "Maytag Product Help",
    url: "https://producthelp.maytag.com/Laundry/Dryers/Dryer/Error_Codes/AF_or_%22Check_Vent%22/AF_or_%22Check_Vent%22_-_Dryer",
    scope: "error_code",
    documentRef: "Defines AF as restricted airflow; source does not enumerate compatible dryer models.",
  }),
  source({
    id: "maytag-dryer-af-f4e3-index",
    title: "Error Codes in Dryers",
    publisher: "Maytag Product Help",
    url: "https://producthelp.maytag.com/Laundry/Dryers/Product_Info/Dryer_Product_Assistance/Error_Codes_in_Dryers",
    scope: "error_code",
    documentRef: "Maytag groups AF and F4E3/F4 E3 as equivalent restricted-airflow displays; model series are not enumerated.",
  }),
  source({
    id: "whirlpool-dryer-not-drying",
    title: "Not Drying",
    publisher: "Whirlpool Product Help",
    url: "https://producthelp.whirlpool.com/Laundry/Dryers/Dryer/Drying_Performance/Not_Drying",
    scope: "diagnostic_procedure",
    documentRef: "Lint-screen, model-appropriate cycle and accessible outside-hood airflow checks; professional vent cleaning if needed.",
  }),
  source({
    id: "maytag-dryer-not-drying",
    title: "Not Drying",
    publisher: "Maytag Product Help",
    url: "https://producthelp.maytag.com/Laundry/Dryers/Dryer/Drying_Performance/Not_Drying",
    scope: "diagnostic_procedure",
    documentRef: "Lint-screen, load/cycle, exterior hood and restricted-airflow checks; source is not tied to a specific model series.",
  }),
  source({
    id: "maytag-dryer-load-guide",
    title: "Properly Loading a Dryer",
    publisher: "Maytag Product Help",
    url: "https://producthelp.maytag.com/Laundry/Dryers/Product_Info/Dryer_Tips_and_Tricks/Properly_Loading_a_Dryer",
    scope: "diagnostic_procedure",
    documentRef: "Maytag says not to tightly pack or overload a dryer and that clothes should move freely; its example fill guidance is not a capacity specification for every model.",
  }),
];
const whirlpoolMaytagDryerRefs = sourceIds(whirlpoolMaytagDryerSources);
const whirlpoolMaytagDryerLoadRefs = ["whirlpool-dryer-not-drying", "maytag-dryer-not-drying", "maytag-dryer-load-guide"];

const whirlpoolMaytagDryerTree = makeTree({
  id: "whirlpool-maytag-dryer-airflow-not-drying",
  slug: "af-not-drying-airflow",
  brand: "whirlpool",
  brandAliases: ["maytag"],
  applianceType: "dryer",
  errorCode: "AF / Check Vent (Whirlpool); AF / F4 E3 (Maytag, model-dependent)",
  title: "Whirlpool / Maytag Dryer AF — Restricted Airflow or Not Drying",
  summary: "Whirlpool and Maytag support identify AF as restricted airflow, not a diagnosis of a failed part. Maytag also documents AF/F4E3 as equivalent displays. Indicator availability varies by model. Limit checks to a cool lint screen, visible accessible vent, outside hood and normal load/cycle guidance; use a professional for concealed restriction or internal service.",
  symptomKeywords: ["AF", "F4 E3", "F4E3", "Check Vent", "dryer not drying", "long dry time", "weak exhaust"],
  difficulty: "easy",
  estimatedTimeMinutes: 25,
  safetyPrerequisites: [
    "Confirm the exact model manual supports the displayed AF/Check Vent/F4E3 indicator; do not assume every model displays it.",
    "Stop using the dryer if there is a burning smell, a dangerously hot/damaged vent, gas odor, or severe airflow blockage.",
    "Do not open the dryer, clean internal lint paths, probe wiring, or work on gas or heating components.",
  ],
  sources: whirlpoolMaytagDryerSources,
  nodes: {
    "sg-safety": gate("sg-safety", "q-model-display", "AF/Check Vent indicators and vent limits vary by model. Keep clear of hot, damaged or gas components; no cabinet opening, internal lint cleaning, mains work or burner work is part of this guide.", [
      "I have the exact dryer model and will check its manual for the displayed code.",
      "I will stop if there is a burning or gas smell, visible damage, or dangerous heat.",
      "I will inspect only accessible external parts and removable filters.",
    ]),
    "q-model-display": question("q-model-display", "Confirm the model and display", "Does the exact model's documentation support Whirlpool AF/Check Vent or Maytag AF/F4E3, or are you troubleshooting a not-drying symptom without a code?", [
      "Record the full model and code. Maytag's support index groups AF and F4E3; Whirlpool and Maytag indicator availability still varies by model.",
      "If the display or brand is outside this scope, stop and use its exact manual rather than transferring this code meaning.",
    ], [
      { label: "Yes — supported display or not-drying symptom", nextNodeId: "q-danger-signs" },
      { label: "No or uncertain — code/model is not covered", nextNodeId: "r-model-service" },
    ], whirlpoolMaytagDryerRefs),
    "q-danger-signs": question("q-danger-signs", "Check for stop-use conditions", "Is there a burning smell, visible vent damage, unusually hot exhaust, gas odor, or an obvious severe blockage?", [
      "Check from outside the appliance without touching hot surfaces or moving a gas/stacked dryer.",
      "Do not run an airflow test if a danger sign or severe restriction is present.",
    ], [
      { label: "Yes — stop-use condition is present", nextNodeId: "r-stop-use" },
      { label: "No — none of these warning signs is present", nextNodeId: "q-lint-screen" },
    ], whirlpoolMaytagDryerRefs),
    "q-lint-screen": question("q-lint-screen", "Check the removable lint screen", "With the dryer off and cool, is the user-removable lint screen clogged?", [
      "Remove and clean only the lint screen identified in the model manual.",
      "Do not open the cabinet to clean internal lint or duct paths.",
    ], [
      { label: "Yes — lint screen is clogged", nextNodeId: "r-clean-screen" },
      { label: "No — lint screen is clear", nextNodeId: "q-visible-vent" },
    ], whirlpoolMaytagDryerRefs, 5),
    "q-visible-vent": question("q-visible-vent", "Inspect the accessible vent and hood", "Is a visible accessible vent section crushed/kinked, or is the safely reachable exterior hood visibly obstructed?", [
      "With the dryer off, look only at the accessible vent section and the exterior exhaust hood from a safe position.",
      "Do not climb, insert tools into ductwork, disconnect the vent, or pull a heavy/stacked dryer forward.",
    ], [
      { label: "Yes — visible restriction can be corrected safely", nextNodeId: "r-visible-vent" },
      { label: "No — no visible restriction is found", nextNodeId: "q-airflow-test" },
    ], whirlpoolMaytagDryerRefs, 10),
    "q-airflow-test": question("q-airflow-test", "Check the outside airflow only if safe", "If your exact manual permits and no stop-use sign is present, is airflow at the exterior hood weak after a 5–10 minute run?", [
      "Run only a normal short cycle if there is no burning smell, severe blockage, gas odor or damaged/hot vent.",
      "From a safe ground-level location, feel for discharge at the outside hood; Whirlpool/Maytag compare normal flow to a hair dryer on high.",
      "Do not climb or dismantle ductwork. If the hood is inaccessible or the airflow seems weak, stop and arrange professional vent cleaning.",
    ], [
      { label: "Yes or uncertain — airflow seems weak or access is unsafe", nextNodeId: "r-vent-pro" },
      { label: "No — airflow is adequate at the safely checked hood", nextNodeId: "q-load-cycle" },
    ], whirlpoolMaytagDryerRefs, 10),
    "q-load-cycle": question("q-load-cycle", "Check the load and normal cycle selection", "Is the load tightly packed, unusually bulky, or on a cycle that does not match the items?", [
      "Compare the load and cycle with the exact model's normal operating guide.",
      "Clothes should move freely; do not exceed model-specific load limits.",
    ], [
      { label: "Yes — the load or cycle is a visible mismatch", nextNodeId: "r-adjust-load" },
      { label: "No — the load and cycle are appropriate", nextNodeId: "r-no-drying-fix" },
    ], whirlpoolMaytagDryerLoadRefs),
    "r-clean-screen": diy("r-clean-screen", "Clean the removable lint screen", "A lint-screen blockage is a user-level airflow check supported by Whirlpool and Maytag.", [
      "Clean the removable screen as the model manual directs and reinstall it before use.",
      "If AF/Check Vent returns or drying remains poor, stop relying on repeated cycles and have the full vent inspected professionally.",
    ], whirlpoolMaytagDryerRefs, 5),
    "r-visible-vent": diy("r-visible-vent", "Correct only an accessible external vent issue", "A safely accessible visible kink or outside-hood obstruction can be corrected without opening the dryer or dismantling ductwork.", [
      "Gently relieve a visible kink only if it can be done without moving the appliance or disconnecting the vent.",
      "Remove only loose debris plainly visible at a safe, ground-level outside hood; do not insert tools into the duct.",
      "Stop if restriction persists or is concealed and arrange professional vent cleaning.",
    ], whirlpoolMaytagDryerRefs, 10),
    "r-adjust-load": diy("r-adjust-load", "Use an appropriate load and cycle", "A correctly sized, freely tumbling load and model-appropriate cycle may improve drying performance without appliance repair.", [
      "Separate bulky items and reduce an overloaded load so laundry can move freely.",
      "Select a cycle recommended for the fabric and load in the exact model manual.",
      "If AF or poor drying persists, stop and arrange professional vent inspection.",
    ], whirlpoolMaytagDryerLoadRefs, 10),
    "r-no-drying-fix": pro("r-no-drying-fix", "Drying performance needs further service", "Airflow can be restricted in concealed ductwork, and internal heating or electrical causes require qualified service.", "The accessible airflow and load checks did not identify a safe correction. Do not open the dryer or diagnose the heater, fuse, burner or wiring.", [
      "Provide the model and exact code or symptom.",
      "Report lint-screen, visible vent, outside airflow and load/cycle checks.",
    ], whirlpoolMaytagDryerRefs),
    "r-vent-pro": pro("r-vent-pro", "Arrange professional vent cleaning or service", "Weak external airflow or inaccessible ductwork cannot be safely cleared by opening the appliance or dismantling concealed vents.", "Stop using the dryer if airflow is weak or the warning persists. Arrange a qualified vent-cleaning service; contact appliance service if the code remains after the vent is verified.", [
      "Provide the model, display and visible vent condition.",
      "Ask for inspection of the full exhaust run and its model-specific length/route limits.",
    ], whirlpoolMaytagDryerRefs),
    "r-stop-use": pro("r-stop-use", "Stop use and arrange qualified service", "Burning odor, severe restriction, gas odor, an unusually hot/damaged vent, or a suspected internal heating fault can create fire, electrical or gas risk.", "Do not run another cycle. Keep clear of hot or damaged areas. For gas odor, leave the area and contact the gas supplier from outside without operating switches.", [
      "Report the warning sign, exact model and code.",
      "For a gas odor, follow the gas supplier's emergency instructions from a safe location.",
    ], whirlpoolMaytagDryerRefs),
    "r-model-service": pro("r-model-service", "Confirm the model-specific code before proceeding", "The official guidance does not enumerate every compatible model or guarantee that every dryer displays AF/Check Vent.", "Use the exact appliance manual or manufacturer support before interpreting an unsupported display.", [
      "Provide the brand, full model and exact display text.",
      "Describe the drying symptom and any warning signs without opening the appliance.",
    ], whirlpoolMaytagDryerRefs),
  },
  faqs: [
    { question: "Does AF identify a failed dryer part?", answer: "No. Whirlpool and Maytag describe AF as restricted airflow; it does not name a failed component. Maytag also documents F4E3/F4 E3 as an equivalent display." },
    { question: "Can I clean the dryer’s internal vent myself?", answer: "This tree limits checks to the removable lint screen and accessible external vent. Use a qualified vent-cleaning service for concealed ductwork or persistent restriction." },
  ],
});

const boschSiemensDryerSources = [
  source({ id: "bosch-wty87h81fg-manual", title: "Installation and operating instructions — Tumble dryer WTY87H81FG", publisher: "Bosch", url: "https://media3.bosch-home.com/Documents/9001336281_A.pdf", scope: "diagnostic_procedure", documentRef: "Model manual describes the empty-condensate-container and clean-lint-filter prompts, optional drain-hose checks and non-fault heat-exchanger rinse." }),
  source({ id: "bosch-wth83f80ch-manual", title: "Tumble dryer WTH83F80CH", publisher: "Bosch", url: "https://media3.bosch-home.com/Documents/9001198808_A.pdf", scope: "diagnostic_procedure", documentRef: "Model-specific symbols and user-accessible EasyClean filter-flap instructions." }),
  source({ id: "siemens-wt4hy790gb-manual", title: "Installation and operating instructions — Tumble dryer WT4HY790GB", publisher: "Siemens", url: "https://media3.bsh-group.com/Documents/9001366876_A.pdf", scope: "diagnostic_procedure", documentRef: "Model-specific empty-container and clean-lint-filter prompts; optional drain-hose checks." }),
  source({ id: "siemens-wt4hxel9dn-manual", title: "Installation and operating instructions — Tumble dryer WT4HXEL9DN", publisher: "Siemens", url: "https://media3.bsh-group.com/Documents/9001606697_C.pdf", scope: "diagnostic_procedure", documentRef: "Model-specific container filter, optional hose and maintenance-flap steps." }),
  source({ id: "bosch-wtg865h4uc-manual", title: "Use and Care Manual — Dryer WTG865H4UC", publisher: "Bosch", url: "https://media3.bosch-home.com/Documents/9001511697_A.pdf", scope: "diagnostic_procedure", documentRef: "U.S./Canada model uses its own lint-filter/condenser and drain-check symbols; manual limits parts repair to authorized service." }),
  source({ id: "siemens-wt45w460in-manual", title: "User manual and installation instructions — Tumble dryer WT45W460IN", publisher: "Siemens", url: "https://media3.bsh-group.com/Documents/9001791324_A.pdf", scope: "diagnostic_procedure", documentRef: "Model-specific condensation-container and fluff-filter symbols; terminology varies by model and market." }),
  source({ id: "siemens-condensate-filter-help", title: "How to clean the filter in the condensate container?", publisher: "Siemens Home Appliances Support", url: "https://www.siemens-home.bsh-group.com/ae/customer-service/support/troubleshooting/tumble-dryer/how-to-clean-filter-in-condensate-container", scope: "diagnostic_procedure", documentRef: "Support procedure applies only when the exact dryer has this removable filter and its model manual permits it; condensate is not drinking water." }),
];
const boschSiemensDryerRefs = sourceIds(boschSiemensDryerSources);

const boschSiemensDryerTree = makeTree({
  id: "bosch-siemens-heat-pump-dryer-filter-container",
  slug: "clean-filter-container-message",
  brand: "bosch",
  brandAliases: ["siemens"],
  applianceType: "dryer",
  errorCode: "Clean Filter / Container Full (model-specific display messages)",
  title: "Bosch / Siemens Heat-Pump Dryer — Filter or Condensate-Container Message",
  summary: "Bosch and Siemens manuals use model- and market-specific wording and symbols. These are maintenance prompts, not a universal error code. Identify the exact E-Nr and follow only its manual for the lint filter, condensate container, optional drain hose or designated user-maintenance flap.",
  symptomKeywords: ["Bosch dryer", "Siemens dryer", "clean filter", "container full", "condensate", "fluff filter", "heat pump dryer"],
  difficulty: "moderate",
  estimatedTimeMinutes: 20,
  safetyPrerequisites: [
    "Identify the full Bosch/Siemens E-Nr and match the exact market manual before interpreting the display.",
    "Treat filter/container messages as model-specific maintenance prompts; do not assume they are the same code across models.",
    "Do not open the cabinet, touch sharp heat-exchanger fins, repair electrical parts or service the sealed heat-pump/refrigerant circuit.",
  ],
  sources: boschSiemensDryerSources,
  compatibleModelPrefixes: [
    { prefix: "WTY87H81FG", seriesName: "Bosch WTY87H81FG", verificationStatus: "verified" },
    { prefix: "WTH83F80CH", seriesName: "Bosch WTH83F80CH", verificationStatus: "verified" },
    { prefix: "WT4HY790GB", seriesName: "Siemens WT4HY790GB", verificationStatus: "verified" },
    { prefix: "WT4HXEL9DN", seriesName: "Siemens WT4HXEL9DN", verificationStatus: "verified" },
    { prefix: "WTG865H4UC", seriesName: "Bosch WTG865H4UC", verificationStatus: "verified" },
    { prefix: "WT45W460IN", seriesName: "Siemens WT45W460IN", verificationStatus: "verified" },
  ],
  nodes: {
    "sg-safety": gate("sg-safety", "q-enr", "There is no universal Clean Filter/Container Full code across Bosch and Siemens dryers. Procedures differ by E-Nr and market; only use maintenance steps expressly assigned to the matching manual.", [
      "I have the exact E-Nr and will use its regional manual.",
      "I will not remove the dryer cabinet or reach into sharp/internal heat-exchanger parts.",
      "I will stop if there is a leak, damaged filter, recurring warning or sealed-system/electrical issue.",
    ]),
    "q-enr": question("q-enr", "Identify the exact E-Nr and manual", "Does the dryer match one of the model-specific Bosch/Siemens manuals cited here, or can you open the official manual for its exact E-Nr?", [
      "Read the rating label without opening a panel; record the complete E-Nr and the country/market.",
      "Match the display symbol or exact message to that manual rather than relying on a generic phrase.",
    ], [
      { label: "Yes — exact E-Nr and matching manual are confirmed", nextNodeId: "q-prompt-type" },
      { label: "No — model/manual is unknown or does not match", nextNodeId: "r-manual-service" },
    ], boschSiemensDryerRefs),
    "q-prompt-type": question("q-prompt-type", "Match the message to its manual", "Does the exact manual instruct you to empty/reseat a condensate container or clean a removable lint/fluff filter?", [
      "Check the manual's display legend and the procedure for the exact message or symbol.",
      "If it is an automatic heat-exchanger rinse/status message, follow the manual's direction not to interrupt it or remove the container, if stated.",
    ], [
      { label: "Yes — the manual gives a user-maintenance step", nextNodeId: "r-manual-maintenance" },
      { label: "The exact WTY87H81FG manual identifies its automatic heat-exchanger rinse/status message", nextNodeId: "r-automatic-rinse" },
      { label: "No, unclear, leak, or service warning", nextNodeId: "r-warning-service" },
    ], boschSiemensDryerRefs),
    "r-manual-maintenance": diy("r-manual-maintenance", "Follow the exact E-Nr user-maintenance procedure", "These prompts and maintenance flaps differ by model; use only the action printed in the matching manual.", [
      "For a container prompt, empty and reseat the container as the model manual directs.",
      "For a filter prompt, remove and clean only the filter the exact manual identifies; rinse only when that manual permits it and dry fully before refitting.",
      "Check an optional drain hose or designated maintenance flap only when the matching manual explicitly describes that consumer step.",
      "Do not interrupt an automatic cleaning/rinse status when the manual says it is not a fault. Stop and contact authorized service if the message returns or a leak persists.",
      "Do not drink or reuse condensate water.",
    ], boschSiemensDryerRefs, 15),
    "r-automatic-rinse": diy("r-automatic-rinse", "Allow the Bosch automatic heat-exchanger rinse to finish", "Use this path only for the automatic rinse/status message identified in the Bosch WTY87H81FG manual; it expressly says the message is not a fault.", [
      "Let the automatic rinse finish without interrupting the programme.",
      "Do not pull out the condensate container during the automatic cleaning.",
      "If the message does not clear, another error appears, or a leak occurs, stop and contact authorized Bosch service.",
    ], ["bosch-wty87h81fg-manual"], 5),
    "r-manual-service": pro("r-manual-service", "Stop until the exact manual is confirmed", "The displayed words or symbols are not universal across Bosch/Siemens models and regions.", "Use the official manual for the full E-Nr or contact Bosch/Siemens support before attempting maintenance.", [
      "Provide the exact E-Nr, country and display wording/symbol.",
      "Describe whether the dryer stopped, whether water is leaking and what user-level cleaning was already performed.",
    ], boschSiemensDryerRefs),
    "r-warning-service": pro("r-warning-service", "Authorized service is needed", "A recurring warning, leak, damaged filter, unclear access procedure or service instruction is outside the cited owner-maintenance steps.", "Stop and contact Bosch/Siemens authorized service. Do not open the cabinet or service the sealed heat-pump system.", [
      "Report the full E-Nr, exact message/symbol and whether the cycle stopped.",
      "Describe only the maintenance steps specified in the model manual that were completed.",
    ], boschSiemensDryerRefs),
  },
  faqs: [
    { question: "Is Clean Filter or Container Full a universal Bosch/Siemens error code?", answer: "No. The manuals use different wording, symbols and procedures by exact model and market. Match the E-Nr to its manual." },
    { question: "Can I open the maintenance flap?", answer: "Only when the exact model manual identifies it as user maintenance and provides the steps. Do not open the cabinet or touch sharp internal heat-exchanger parts." },
  ],
});

const samsungFridgeSources = [
  source({ id: "samsung-fridge-code-canada", title: "Common Samsung refrigerator error codes and their meaning", publisher: "Samsung Canada Support", url: "https://www.samsung.com/ca/support/home-appliances/samsung-refrigerator-error-codes/", scope: "error_code", documentRef: "Explicitly maps 22E/22C to a fridge-fan error and gives a model-unspecified unplug/doors-open defrost step." }),
  source({ id: "samsung-fridge-code-uk", title: "The display of my Fridge Freezer isn't working after a power cut", publisher: "Samsung UK Support", url: "https://www.samsung.com/uk/support/home-appliances/the-display-of-my-fridge-freezer-is-not-working-after-a-power-cut/", scope: "error_code", documentRef: "Groups 21E/22E/22C as fridge-fan issues; notes a fan may be frozen or jammed. Model list is not provided." }),
  source({ id: "samsung-fridge-error-us", title: "Samsung refrigerator error codes", publisher: "Samsung US Support", url: "https://www.samsung.com/us/support/troubleshoot/TSG10007315/", scope: "diagnostic_procedure", documentRef: "General fan-error advice includes an unplugged defrost when directed and service if the error returns." }),
  source({ id: "samsung-fridge-cooling", title: "Cooling issues with Samsung refrigerator or freezer", publisher: "Samsung US Support", url: "https://www.samsung.com/us/support/troubleshoot/TSG10003479/", scope: "diagnostic_procedure", documentRef: "Model-general door-seal, surrounding clearance and interior-vent spacing advice." }),
  source({ id: "samsung-fridge-frost", title: "Frost forms in the Samsung freezer, refrigerator, or ice bucket", publisher: "Samsung US Support", url: "https://www.samsung.com/us/support/troubleshoot/TSG10007222/", scope: "diagnostic_procedure", documentRef: "Safe frost handling; warns against using a hair dryer and directs service for recurring or inaccessible frost." }),
  source({ id: "samsung-fridge-manual-lookup", title: "Manuals & Software | Official Samsung Support US", publisher: "Samsung US Support", url: "https://www.samsung.com/us/support/downloads/", scope: "compatible_models", documentRef: "Official lookup page directs users to search for manuals and software by model code or product name; it does not verify a 22E/22C code meaning." }),
];
const samsungFridgeRefs = sourceIds(samsungFridgeSources);

const samsungFridgeTree = makeTree({
  id: "samsung-refrigerator-22e-22c-fan-error",
  slug: "22e-22c-fridge-fan",
  brand: "samsung",
  applianceType: "refrigerator",
  errorCode: "22E / 22C (regional support mapping; model-dependent)",
  title: "Samsung Refrigerator 22E / 22C — Fridge-Fan Triage",
  summary: "Samsung Canada explicitly maps 22E/22C to a fridge-fan error; UK support also groups these codes as fan issues. The general pages do not identify compatible models. Confirm the exact model manual. Limit checks to door closure, visible vent clearance and the manufacturer-supported unplugged defrost only when safe for stored food; recurring codes need Samsung service.",
  symptomKeywords: ["22E", "22C", "fridge fan", "freezer frost", "refrigerator fan error"],
  difficulty: "moderate",
  estimatedTimeMinutes: 180,
  safetyPrerequisites: [
    "Confirm the exact model and its regional manual; Samsung's support articles do not enumerate all compatible model series.",
    "Protect perishable food before any manufacturer-directed power-off defrost lasting several hours.",
    "Do not remove panels, reach into a fan, probe wiring or attempt sealed refrigerant-system work.",
  ],
  sources: samsungFridgeSources,
  nodes: {
    "sg-safety": gate("sg-safety", "q-code-model", "The 22E/22C mapping is present in Samsung regional support pages but is not verified for every model. A multi-hour unplugged defrost can warm food; do not open panels or access the internal fan.", [
      "I have recorded the full model, region and exact 22E/22C display.",
      "I can protect perishable food before any power-off defrost.",
      "I will not remove panels, reach into a fan, or use a hair dryer to remove frost.",
    ]),
    "q-code-model": question("q-code-model", "Confirm the code and model scope", "Does the exact refrigerator display 22E or 22C, and have you checked the exact model manual or Samsung support for its meaning?", [
      "Samsung Canada maps 22E/22C to a fridge-fan error and Samsung UK groups them with fan issues, but neither page lists every compatible model.",
      "If your model manual assigns a different meaning, follow that manual instead of this tree.",
    ], [
      { label: "Yes — exact 22E/22C and Samsung model confirmed", nextNodeId: "q-door-vents" },
      { label: "No or uncertain — code/model is different", nextNodeId: "r-model-service" },
    ], ["samsung-fridge-code-canada", "samsung-fridge-code-uk", "samsung-fridge-manual-lookup"]),
    "q-door-vents": question("q-door-vents", "Check door closure and visible vents", "Was a door left open, is something preventing full closure, or is food blocking a visible interior vent?", [
      "Check normal door closure and visible seals; move only food items that plainly block vents, leaving the spacing described in the model manual.",
      "Clean a dirty accessible gasket gently with warm soapy water and dry it; request service for a torn or damaged seal.",
    ], [
      { label: "Yes — a visible door/vent issue is present", nextNodeId: "r-correct-door-vents" },
      { label: "No — doors close and visible vents are clear", nextNodeId: "q-safe-defrost" },
    ], samsungFridgeRefs, 10),
    "q-safe-defrost": question("q-safe-defrost", "Decide whether a safe defrost is possible", "Can you safely unplug the refrigerator and protect perishable food for the manufacturer-described few-hours door-open defrost?", [
      "Use the code-specific Samsung instructions only if they match your exact model and region.",
      "Store food safely before the defrost; do not unplug a wet/damaged connection or handle electrical parts.",
    ], [
      { label: "Yes — food and power-off steps can be handled safely", nextNodeId: "r-defrost-fan" },
      { label: "No — safe food storage or safe power isolation is not possible", nextNodeId: "r-service-fan" },
    ], samsungFridgeRefs),
    "r-correct-door-vents": diy("r-correct-door-vents", "Correct visible door or airflow obstruction", "Samsung lists prolonged door opening and blocked/poorly closed doors among possible fan-error circumstances; visible food/closure issues can be corrected without opening the appliance.", [
      "Remove only a visible item preventing normal door closure or blocking an interior vent.",
      "Close the doors normally and protect food if the refrigerator is not cooling adequately.",
      "Do not clear internal ice with heat or tools. If 22E/22C remains or returns, contact Samsung service.",
    ], samsungFridgeRefs, 10),
    "r-defrost-fan": diy("r-defrost-fan", "Follow the model-approved power-off defrost", "Samsung's regional 22E/22C support guidance describes leaving the refrigerator unplugged with its doors open for a few hours, then restarting; this is not an internal fan repair.", [
      "Unplug only at a safe, dry, accessible plug and leave the doors open for the period specified by Samsung for the exact model/region.",
      "Protect perishable food throughout the defrost; do not use a hair dryer or open any panel.",
      "Restart and close the doors normally. If the code returns, stop and request Samsung service.",
    ], samsungFridgeRefs, 180),
    "r-service-fan": pro("r-service-fan", "Samsung service is needed", "The official defrost step may not be safe without food protection or reliable power isolation; internal fan work is not a consumer procedure.", "Keep the appliance closed as appropriate for food safety and contact Samsung service. Do not open panels or attempt fan repair.", [
      "Report the exact model, region and code.",
      "Describe the door/vent check and why an unplugged defrost was not safe or possible.",
    ], samsungFridgeRefs),
    "r-model-service": pro("r-model-service", "Confirm the exact model-code mapping", "The regional general support pages do not list every refrigerator model; code meanings can be model-specific.", "Use the exact model manual or Samsung support to confirm whether 22E/22C applies before following the defrost guidance.", [
      "Provide the full model and region.",
      "Report the exact display, temperature behavior and visible door/vent observations.",
    ], samsungFridgeRefs),
  },
  faqs: [
    { question: "Does 22E/22C always mean the same fault on Samsung refrigerators?", answer: "Samsung regional support pages identify a fridge-fan issue, but they do not list all model series. Confirm the display against the exact model manual." },
    { question: "Can I use a hair dryer to remove frost?", answer: "No. Samsung warns against using a hair dryer. Do not remove panels or reach into the fan; request service for recurring or inaccessible frost." },
  ],
});

const whirlpoolKitchenAidFridgeSources = [
  source({ id: "whirlpool-fridge-french-door-warm-section", title: "Not Cooling - Refrigerator Section - Refrigerator", publisher: "Whirlpool Product Help", url: "https://producthelp.whirlpool.com/Refrigeration/Full-Size_Refrigerators/French_Door_Bottom_Freezer_Refrigerator/Operation/Temperature_Concerns/Refrigerator/Not_Cooling_-_Refrigerator_Section_-_Refrigerator", scope: "diagnostic_procedure", documentRef: "French-door bottom-freezer guidance for cold-air vents, blocked return airflow, settings and model-specific coil access." }),
  source({ id: "kitchenaid-fridge-french-door-warm-section", title: "Not Cooling - Refrigerator Section - Refrigerator", publisher: "KitchenAid Product Help", url: "https://producthelp.kitchenaid.com/Refrigeration/Full-Size_Refrigerators/French_Door_Bottom_Freezer_Refrigerator/Operation/Temperature_Concerns/Refrigerator/Not_Cooling_-_Refrigerator_Section_-_Refrigerator", scope: "diagnostic_procedure", documentRef: "KitchenAid French-door bottom-freezer guidance for vents, cold-air circulation and model-specific coil access." }),
  source({ id: "whirlpool-fridge-vent-check", title: "How to Check the Air Vents for Blockage — Ensuring Proper Air Flow", publisher: "Whirlpool Product Help", url: "https://producthelp.whirlpool.com/Refrigeration/Full-Size_Refrigerators/Product_Info/Tips_and_Tricks/How_to_Check_the_Air_Vents_for_Blockage_-_Ensuring_Proper_Air_Flow", scope: "diagnostic_procedure", documentRef: "Visible vents in both compartments, airflow-related temperature clues and model-dependent vent locations." }),
  source({ id: "kitchenaid-fridge-vent-check", title: "How to Check the Air Vents for Blockage — KitchenAid Refrigerator", publisher: "KitchenAid Product Help", url: "https://producthelp.kitchenaid.com/Refrigeration/Full-Size_Refrigerators/Product_Info/Tips_and_Tricks/How_to_Check_the_Air_Vents_for_Blockage_-_Ensuring_Proper_Air_Flow", scope: "diagnostic_procedure", documentRef: "Visible vent-clearance guidance across named KitchenAid refrigerator categories; vent locations vary by model." }),
  source({ id: "kitchenaid-door-sealing", title: "Doors Not Sealing - French Door Refrigerator", publisher: "KitchenAid Product Help", url: "https://producthelp.kitchenaid.com/Refrigeration/Full-Size_Refrigerators/French_Door_Bottom_Freezer_Refrigerator/Door_Concerns/Door_Not_Sealing/Doors_Not_Sealing_-_French_Door_Refrigerator", scope: "diagnostic_procedure", documentRef: "KitchenAid French-door guidance supports checking packages that prevent closure and dirty/sticky gaskets; it does not establish gasket failure on other models." }),
  source({ id: "whirlpool-condenser-coil-safety", title: "How and When to Safely Clean the Condenser Coils", publisher: "Whirlpool Product Help", url: "https://producthelp.whirlpool.com/Refrigeration/Full-Size_Refrigerators/Product_Info/Cleaning_and_Care/How_and_When_to_Safely_Clean_the_Condenser_Coils", scope: "repair_guidance", documentRef: "Some models do not need coil cleaning and some are technician-only; exact model manual controls safe access." }),
  source({ id: "kitchenaid-condenser-coil-safety", title: "How and When to Safely Clean the Condenser Coils", publisher: "KitchenAid Product Help", url: "https://producthelp.kitchenaid.com/Refrigeration/Full-Size_Refrigerators/Product_Info/Cleaning_and_Care/How_and_When_to_Safely_Clean_the_Condenser_Coils", scope: "repair_guidance", documentRef: "Model-specific coil access and power-isolation precautions; some models are technician-only." }),
  source({ id: "whirlpool-gasket-cleaning", title: "Cleaning the Interior of the Refrigerator", publisher: "Whirlpool Product Help", url: "https://producthelp.whirlpool.com/Refrigeration/Full-Size_Refrigerators/Product_Info/Cleaning_and_Care/Cleaning_the_Interior_of_the_Refrigerator", scope: "diagnostic_procedure", documentRef: "Gentle accessible gasket cleaning with mild soap and water; avoid liquid entering vents." }),
];
const whirlpoolKitchenAidFridgeRefs = sourceIds(whirlpoolKitchenAidFridgeSources);
const whirlpoolKitchenAidVentRefs = ["whirlpool-fridge-french-door-warm-section", "kitchenaid-fridge-french-door-warm-section", "whirlpool-fridge-vent-check", "kitchenaid-fridge-vent-check"];
const whirlpoolKitchenAidDoorSealRefs = ["whirlpool-fridge-french-door-warm-section", "kitchenaid-fridge-french-door-warm-section", "whirlpool-gasket-cleaning", "kitchenaid-door-sealing"];
const whirlpoolKitchenAidCoilRefs = ["whirlpool-fridge-french-door-warm-section", "kitchenaid-fridge-french-door-warm-section", "whirlpool-condenser-coil-safety", "kitchenaid-condenser-coil-safety"];

const whirlpoolKitchenAidFridgeTree = makeTree({
  id: "whirlpool-kitchenaid-fridge-warm-section",
  slug: "warm-fridge-cold-freezer",
  brand: "whirlpool",
  brandAliases: ["kitchenaid"],
  applianceType: "refrigerator",
  title: "Whirlpool / KitchenAid Refrigerator — Fresh-Food Section Warm, Freezer Cold",
  summary: "This is symptom triage, not a code diagnosis. Manufacturer guidance supports checking visible airflow vents, food placement and door sealing. Airflow components and condenser-coil access vary by exact model; do not force a damper or open internal panels. Refer to qualified service for unresolved cooling or sealed-system/electrical work.",
  symptomKeywords: ["warm fridge", "cold freezer", "refrigerator not cooling", "fresh food warm", "blocked airflow", "fridge vent", "damper"],
  difficulty: "easy",
  estimatedTimeMinutes: 25,
  safetyPrerequisites: [
    "Check the exact model manual before adjusting a control or cleaning condenser coils; vent locations and coil access vary by model.",
    "Limit first checks to visible food/vent placement, normal door closure and accessible gasket cleaning.",
    "Do not force an airflow damper, remove internal panels, probe wiring or perform sealed refrigerant-system work.",
  ],
  sources: whirlpoolKitchenAidFridgeSources,
  nodes: {
    "sg-safety": gate("sg-safety", "q-visible-vents", "A warm refrigerator section with a cold freezer is a symptom, not proof of a failed damper or fan. Model design and service access vary; do not open panels or handle electrical/refrigerant parts.", [
      "I will identify the full model before adjusting controls or cleaning coils.",
      "I will check only visible vents, food placement, doors and accessible gasket surfaces first.",
      "I will stop if there is a leak, damaged wiring, hot/burning smell or internal service is needed.",
    ]),
    "q-visible-vents": question("q-visible-vents", "Check visible vents and food placement", "Are visible supply or return vents blocked by food packages, or is the compartment unusually overfilled?", [
      "Check visible vents in both compartments without removing covers.",
      "Rearrange only food items that clearly obstruct airflow; keep the model manual's clearance guidance.",
    ], [
      { label: "Yes — visible food/vent obstruction is present", nextNodeId: "r-clear-vents" },
      { label: "No — visible vents are clear", nextNodeId: "q-door-seal" },
    ], whirlpoolKitchenAidVentRefs, 10),
    "q-door-seal": question("q-door-seal", "Check door closure and accessible seals", "Do packages prevent a door from closing, or is an accessible gasket visibly dirty or obstructed?", [
      "Check that drawers, bins and packages do not stop normal door closure.",
      "Inspect only accessible gasket surfaces; do not pull off or replace a seal as part of this check.",
    ], [
      { label: "Yes — a visible closure or gasket issue is present", nextNodeId: "r-correct-seal" },
      { label: "No — doors close and accessible seals look clear", nextNodeId: "q-coil-manual" },
    ], whirlpoolKitchenAidDoorSealRefs, 10),
    "q-coil-manual": question("q-coil-manual", "Check the exact manual before any coil cleaning", "Does the exact model manual expressly identify a user-accessible condenser-coil cleaning procedure that can be followed safely?", [
      "Some Whirlpool/KitchenAid models do not require coil cleaning, and some are technician-only.",
      "Do not remove an internal cover or proceed if power cannot be safely isolated or the procedure is unclear.",
    ], [
      { label: "Yes — exact model manual allows safe consumer cleaning", nextNodeId: "r-model-coils" },
      { label: "No, unclear, or technician-only", nextNodeId: "r-cooling-service" },
    ], whirlpoolKitchenAidCoilRefs),
    "r-clear-vents": diy("r-clear-vents", "Restore clear airflow around visible vents", "Manufacturer guidance identifies blocked supply/return vents and overloading as possible contributors to warm spots or uneven cooling.", [
      "Move only food packages that plainly block visible vents; do not remove vent covers or reach behind them.",
      "Close the doors normally and monitor temperatures using the model manual's cooling guidance.",
      "If the fresh-food section remains warm, stop and request qualified service rather than assuming a damper failure.",
    ], whirlpoolKitchenAidVentRefs, 10),
    "r-correct-seal": diy("r-correct-seal", "Correct visible door obstruction and clean the gasket", "A package preventing full closure or a dirty accessible gasket can be corrected without removing the door or opening a panel.", [
      "Remove the visible package/bin obstruction and confirm the door closes normally.",
      "Wipe the accessible gasket gently with a damp cloth and mild soap, then dry it; do not allow liquid into vents.",
      "Request service for a torn, warped or persistently unsealed gasket or if cooling remains uneven.",
    ], whirlpoolKitchenAidDoorSealRefs, 10),
    "r-model-coils": diy("r-model-coils", "Use only the exact manual's coil-cleaning steps", "Coil cleaning is suitable for a consumer only when the exact model manual describes that maintenance and the access is safe.", [
      "Follow the exact manual's power-isolation and access procedure; do not proceed if the plug or controls are wet, hot or damaged.",
      "Do not disturb water lines or bend fins/tubing, remove internal covers, or reach into electrical/mechanical components.",
      "Reinstall any user-removable grille/panel exactly as the manual directs before restoring power.",
      "If the manual does not identify user-cleanable coils or cooling remains poor, stop and arrange service.",
    ], whirlpoolKitchenAidCoilRefs, 20),
    "r-cooling-service": pro("r-cooling-service", "Cooling diagnosis needs qualified service", "A damper, fan, sensor, control or sealed-system fault cannot be diagnosed by forcing parts or opening the refrigerator; some coils are explicitly technician-only.", "The visible vent, seal and model-approved cleaning checks are complete or do not apply. Request manufacturer-qualified service for the persistent warm compartment.", [
      "Give the technician the exact model and the fresh-food/freezer temperature pattern.",
      "Report visible vent, door-seal and model-manual coil checks already completed.",
    ], whirlpoolKitchenAidFridgeRefs),
  },
  faqs: [
    { question: "Does a cold freezer and warm refrigerator prove the damper failed?", answer: "No. Manufacturer guidance says blocked airflow can contribute, but the symptom does not identify a failed component. Vent locations and airflow controls vary by model." },
    { question: "Can I clean every Whirlpool or KitchenAid refrigerator coil?", answer: "No. The manufacturers say some models need no coil cleaning and some are technician-only. Follow the exact model manual or contact service." },
  ],
});

const ovenSources = [
  source({ id: "ge-oven-f2-f20-codes", title: "Range & Wall Oven — Oven Error, Fault or Function Codes", publisher: "GE Appliances", url: "https://products.geappliances.com/appliance/gea-support-search-content?contentId=16238", scope: "error_code", documentRef: "For electronic-control range/wall-oven models, F2/F20 indicates oven temperature exceeded a preset threshold; GE says trained service should diagnose fault codes, recommends keeping the breaker off until service, and its list is not exhaustive." }),
  source({ id: "frigidaire-oven-error-guide", title: "Oven Error Codes and Alarms Guide", publisher: "Frigidaire Owner Support", url: "https://owner.frigidaire.com/support-articles/article/oven-error-codes-and-alarms-guide", scope: "error_code", documentRef: "Calls F10 thermal runaway; standard range/wall oven guidance says higher-than-normal temperature, turn off/cool and request support if it persists. Exact fuel/model scope is not enumerated." }),
  source({ id: "frigidaire-electric-range-f10", title: "Ranges Error Code F10 — Thermal Runaway", publisher: "Frigidaire Owner Support", url: "https://owner.frigidaire.com/support-articles/article/1846382-ranges-error-code-f10-thermal-runaway", scope: "diagnostic_procedure", documentRef: "Applies to electric ranges; one power reset up to 30 seconds using an accessible plug or breaker, then installer/service if unresolved." }),
  source({ id: "ge-gas-range-odor-safety", title: "Gas Range — What is Normal Operation vs What Requires Service", publisher: "GE Appliances", url: "https://products.geappliances.com/appliance/gea-support-search-content?contentId=22102", scope: "repair_guidance", documentRef: "Gas-odor safety: do not touch switches; call the gas supplier from outside. Not a fault-code definition." }),
];
const ovenRefs = sourceIds(ovenSources);

const geFrigidaireOvenTree = makeTree({
  id: "ge-frigidaire-oven-f10-f2-model-scope",
  slug: "f10-f2-model-scoped",
  brand: "ge",
  brandAliases: ["frigidaire"],
  applianceType: "oven",
  errorCode: "GE F2/F20; Frigidaire F10 (electric range; distinct brand meanings)",
  title: "GE / Frigidaire Oven — F10 or F2/F20 Model-Scoped Safety Triage",
  summary: "Do not transfer code meanings between brands. GE documents F2/F20 as an over-temperature threshold on electronic-control ranges/wall ovens; Frigidaire identifies F10 as thermal runaway and its reset article applies to electric ranges. The cited sources do not verify GE F10 or Frigidaire F2. Confirm the exact model and fuel; internal sensor, wiring, control and gas work are pro-only.",
  symptomKeywords: ["GE oven F2", "GE F20", "Frigidaire F10", "oven over temperature", "thermal runaway", "range fault"],
  difficulty: "advanced",
  estimatedTimeMinutes: 15,
  safetyPrerequisites: [
    "Identify the exact brand, model, fuel type and displayed code; do not infer GE F10 or Frigidaire F2 from another manufacturer's chart.",
    "Do not open the oven/range, test sensor wiring, replace a control board, or work on internal mains voltage.",
    "Do not reset a gas appliance or operate switches if gas odor is present; follow the gas supplier's emergency guidance from a safe location.",
    "Keep the appliance off and arrange service for uncontrolled heating, smoke, recurring over-temperature code, or any gas concern.",
  ],
  sources: ovenSources,
  nodes: {
    "sg-safety": gate("sg-safety", "q-brand-code", "Over-temperature alerts can involve serious heat and electrical risk. Code meanings differ by brand and model; gas ranges require additional caution. No internal repair, wiring or gas work is included.", [
      "I have the exact brand, model, fuel type and display code.",
      "I will not open panels, touch sensor wires, or perform internal electrical/gas work.",
      "I will stop if there is gas odor, smoke, fire, or uncontrolled heating.",
    ]),
    "q-brand-code": question("q-brand-code", "Match brand, code and fuel type", "Which exact supported case matches the model manual: GE F2/F20 on an electronic-control range/wall oven, or Frigidaire F10 on an electric range?", [
      "Do not map GE F2/F20 to Frigidaire or map Frigidaire F10 to GE; the meanings differ.",
      "The cited Frigidaire reset scope is electric ranges. If the unit is gas or the code/model is unclear, do not use the reset branch.",
    ], [
      { label: "GE F2/F20 — electronic-control range or wall oven", nextNodeId: "r-ge-service" },
      { label: "Frigidaire F10 — confirmed electric range", nextNodeId: "q-f10-safe-reset" },
      { label: "Other code, gas model, or uncertain scope", nextNodeId: "r-out-of-scope" },
    ], ovenRefs),
    "q-f10-safe-reset": question("q-f10-safe-reset", "Check whether one power reset is safe and permitted", "Is there no gas odor, smoke, or uncontrolled heating, and does the exact Frigidaire electric-range manual/support guidance allow a single reset?", [
      "Turn the oven off and let hot surfaces cool without touching them.",
      "Use only an accessible plug or user-accessible breaker if the exact model's Frigidaire guidance permits it; do not remove a panel or handle wiring.",
      "Do not perform a reset if the appliance is gas, model scope is uncertain, or any hazard is present.",
    ], [
      { label: "Yes — safe electric-range scope and reset instructions are confirmed", nextNodeId: "r-frigidaire-reset" },
      { label: "No — hazard, gas model, unclear manual, or recurring code", nextNodeId: "r-out-of-scope" },
    ], ovenRefs, 5),
    "r-frigidaire-reset": diy("r-frigidaire-reset", "Follow the exact Frigidaire electric-range reset guidance", "Frigidaire's cited F10 reset article is explicitly for electric ranges and limits the reset to up to 30 seconds; it does not authorize internal diagnosis.", [
      "If and only if the exact model manual confirms the step and the appliance is safe and cool, perform one power reset of up to 30 seconds using the accessible plug or user-accessible breaker.",
      "Restore power and observe only normal operation from outside the appliance.",
      "If F10 remains or returns, stop using the oven and contact Frigidaire/qualified service; do not repeat resets or open the appliance.",
    ], ovenRefs, 5),
    "r-ge-service": pro("r-ge-service", "GE over-temperature code needs trained service", "GE says a trained service technician should diagnose oven fault codes and recommends leaving the circuit breaker off until service. Do not approach or operate switches if gas odor is present.", "For GE F2/F20, keep the appliance off pending qualified service. Only if there is no gas odor, smoke, fire, or other immediate hazard and the breaker is safely accessible, switch off the oven circuit breaker and leave it off until serviced. If there is gas odor, do not operate switches; leave the area and contact the gas supplier from outside.", [
      "Report the full model, fuel type and exact F2/F20 display.",
      "Describe whether the oven was still heating. Do not reset or approach a switch if gas odor is present.",
    ], ovenRefs),
    "r-out-of-scope": pro("r-out-of-scope", "Stop and confirm the model-specific safety procedure", "The cited reset does not apply to uncertain models or gas ranges, and gas odor, smoke or uncontrolled heat creates a safety risk.", "Do not reset or use an out-of-scope appliance. For gas odor, do not operate electrical switches; leave the area and call the gas supplier from outside. For smoke, fire or immediate danger, contact local emergency services.", [
      "Provide the exact brand, model, fuel type and code to manufacturer support.",
      "If gas odor is present, contact the gas supplier from outside; do not operate switches or attempt electrical resets.",
    ], ovenRefs),
  },
  faqs: [
    { question: "Does GE F2 mean the same thing as Frigidaire F2 or F10?", answer: "No. GE's cited guide maps F2/F20 to an over-temperature threshold; Frigidaire's cited guide labels F10 thermal runaway. The sources do not establish Frigidaire F2 or GE F10 meanings." },
    { question: "Can I reset a gas oven with F10?", answer: "This tree does not offer that reset. The cited Frigidaire reset article applies to electric ranges only; confirm the exact gas model procedure with manufacturer support and stop for any gas odor." },
  ],
});

const microwaveSources = [
  source({ id: "panasonic-h97-h98-au", title: "H97 or H98 error displayed on microwave", publisher: "Panasonic Australia Support", url: "https://p-cube.panasonic.com/au/s/article/PAU90021", scope: "error_code", documentRef: "Regional Panasonic support says H97/H98 may follow a power surge or indicate a power PCB/magnetron problem; first-appearance reset advice is Australia-specific." }),
  source({ id: "panasonic-sn75-sn76-manual", title: "Owner’s Manual — NN-SN76LS, NN-SN75LB, NN-SN75LW", publisher: "Panasonic North America", url: "https://help.na.panasonic.com/wp-content/uploads/2023/02/NNSN75_SN76_F0003CK20AP_ENG.pdf", scope: "compatible_models", documentRef: "Exact named-model manual says H00/H97/H98 indicates power-supply failure and directs the user to an authorized service center." }),
  source({ id: "panasonic-sn67-sn686-manual", title: "Owner’s Manual — NN-SN686S, NN-SN67HS", publisher: "Panasonic North America", url: "https://help.na.panasonic.com/wp-content/uploads/2023/02/NNSN67HS_SN686_PA0216-30817_ENG.pdf", scope: "compatible_models", documentRef: "Exact named-model manual identifies H00/H97/H98 as power-supply failure and prohibits outer-panel removal/unauthorized repair." }),
  source({ id: "panasonic-microwave-no-heat", title: "No Heat, Low Heat", publisher: "Panasonic North America Support", url: "https://help.na.panasonic.com/answers/troubleshooting-no-cooking-no-heating-step-by-step-microwave/", scope: "diagnostic_procedure", documentRef: "External door closure/power-level checks; directs H97/H98 to authorized service." }),
  source({ id: "lg-microwave-no-heat", title: "LG Microwave — Why is My Microwave Not Heating Properly?", publisher: "LG USA Support", url: "https://www.lg.com/us/support/help-library/lg-microwave-why-is-my-microwave-not-heating-properly--20153229630502", scope: "diagnostic_procedure", documentRef: "LG no-heat guidance does not substantiate H97/H98; internal diagnosis is service work." }),
  source({ id: "lg-microwave-no-power", title: "LG Microwave Oven — Troubleshooting No Power Issue", publisher: "LG USA Support", url: "https://www.lg.com/us/support/help-library/lg-microwave-oven-troubleshooting-no-power-issue--1429709038316", scope: "diagnostic_procedure", documentRef: "External plug/outlet checks only; damaged electrical connection or persistent no-power condition needs service." }),
  source({ id: "samsung-microwave-no-heat", title: "Samsung microwave does not heat", publisher: "Samsung US Support", url: "https://www.samsung.com/us/support/troubleshoot/TSG10007304/", scope: "diagnostic_procedure", documentRef: "Samsung external checks include Demo mode, timer versus cooking program, door closure and accessible frame debris; no H97/H98 mapping is made." }),
  source({ id: "samsung-microwave-code-guide", title: "What does the error code on my Samsung microwave mean?", publisher: "Samsung US Support", url: "https://www.samsung.com/us/support/troubleshoot/TSG10007495/", scope: "error_code", documentRef: "Samsung US code article does not list H97/H98; its list is not established as exhaustive for all models/markets." }),
  source({ id: "samsung-microwave-power-level", title: "How to cook with your Samsung microwave", publisher: "Samsung US Support", url: "https://www.samsung.com/us/support/answer/ANS10002318/", scope: "diagnostic_procedure", documentRef: "Normal power-level control guidance varies by model; use the exact manual." }),
];
const microwavePanasonicManualRefs = ["panasonic-sn75-sn76-manual", "panasonic-sn67-sn686-manual"];
const microwaveCodeScopeRefs = ["panasonic-h97-h98-au", ...microwavePanasonicManualRefs, "lg-microwave-no-heat", "samsung-microwave-no-heat", "samsung-microwave-code-guide"];
const microwaveOperatingRefs = ["panasonic-microwave-no-heat", "samsung-microwave-no-heat", "samsung-microwave-power-level"];
const microwaveExternalPowerRefs = ["panasonic-microwave-no-heat", "lg-microwave-no-power", "samsung-microwave-no-heat"];
const microwaveUnsupportedCodeRefs = ["panasonic-h97-h98-au", ...microwavePanasonicManualRefs, "lg-microwave-no-heat", "samsung-microwave-no-heat", "samsung-microwave-code-guide"];
const microwaveNoHeatServiceRefs = ["panasonic-microwave-no-heat", "lg-microwave-no-heat", "samsung-microwave-no-heat"];

const microwaveTree = makeTree({
  id: "panasonic-lg-samsung-microwave-no-heat-h97-h98",
  slug: "not-heating-h97-h98-safety",
  brand: "panasonic",
  brandAliases: ["lg", "samsung"],
  applianceType: "microwave",
  errorCode: "Not heating / H97-H98 (verified Panasonic scope only)",
  title: "Microwave Not Heating — Panasonic H97/H98 and Safe External Checks",
  summary: "Panasonic manuals verify H97/H98 for the cited Panasonic models and direct authorized service. The reviewed LG/Samsung support sources do not establish those codes for their models. Across all brands, homeowner checks stop at normal controls, accessible external power and ordinary door closure; never open the cabinet or perform high-voltage/internal work, even when unplugged.",
  symptomKeywords: ["microwave not heating", "H97", "H98", "no heat", "low power", "door latch", "Panasonic microwave"],
  difficulty: "advanced",
  estimatedTimeMinutes: 10,
  safetyPrerequisites: [
    "Microwave high-voltage components can remain hazardous; never open the cabinet, remove the outer panel, or attempt internal diagnosis, even when unplugged.",
    "H97/H98 is verified in the cited Panasonic manuals for NN-SN76LS, NN-SN75LB, NN-SN75LW, NN-SN686S and NN-SN67HS; do not transfer this mapping to LG or Samsung.",
    "Do not adjust, force or bypass a door latch/interlock or repair mains wiring, outlet, cord or breaker.",
  ],
  sources: microwaveSources,
  compatibleModelPrefixes: [
    { prefix: "NN-SN76LS", seriesName: "Panasonic NN-SN76LS", verificationStatus: "verified" },
    { prefix: "NN-SN75LB", seriesName: "Panasonic NN-SN75LB", verificationStatus: "verified" },
    { prefix: "NN-SN75LW", seriesName: "Panasonic NN-SN75LW", verificationStatus: "verified" },
    { prefix: "NN-SN686S", seriesName: "Panasonic NN-SN686S", verificationStatus: "verified" },
    { prefix: "NN-SN67HS", seriesName: "Panasonic NN-SN67HS", verificationStatus: "verified" },
  ],
  nodes: {
    "sg-safety": gate("sg-safety", "q-code", "Strict microwave high-voltage hard stop: never open the outer cabinet, even unplugged. H97/H98 is supported for the cited Panasonic models only; it is not a shared LG/Samsung code in the evidence reviewed.", [
      "I will not open the microwave cabinet, even when it is unplugged.",
      "I will not test or bypass door interlocks or work on internal electrical/high-voltage components.",
      "I have the exact brand, model and code, or I will use only normal external controls.",
    ]),
    "q-code": question("q-code", "Check the exact display and brand", "Is H97 or H98 displayed, and is the microwave a Panasonic model listed in the cited manuals?", [
      "Panasonic manuals explicitly cover NN-SN76LS, NN-SN75LB, NN-SN75LW, NN-SN686S and NN-SN67HS; other Panasonic models still need their exact manual.",
      "LG and Samsung sources reviewed here do not substantiate H97/H98 for those brands. Do not infer the code meaning from this tree.",
    ], [
      { label: "Yes — Panasonic H97/H98 on a cited model", nextNodeId: "r-panasonic-hv-service" },
      { label: "H97/H98 on another model or brand, or model is uncertain", nextNodeId: "r-unsupported-code" },
      { label: "No H97/H98 — microwave simply does not heat", nextNodeId: "q-normal-controls" },
    ], microwaveCodeScopeRefs),
    "q-normal-controls": question("q-normal-controls", "Check normal operating settings only", "Is the microwave set to a normal cooking program and an intended power level, rather than a timer or model-specific Demo mode?", [
      "Use only the ordinary buttons/controls and the exact model manual; Samsung notes Demo mode and Kitchen Timer can be mistaken for a no-heat condition.",
      "Do not run internal tests, remove covers or bypass a door interlock.",
    ], [
      { label: "No — a visible timer/demo/setting mismatch is present", nextNodeId: "r-correct-settings" },
      { label: "Yes — normal cook mode and power level are set", nextNodeId: "q-door-power" },
    ], microwaveOperatingRefs, 5),
    "q-door-power": question("q-door-power", "Check only the external door and power connection", "Does the door close normally and is the external plug/outlet undamaged and safely connected?", [
      "Confirm normal door closure and wipe only accessible exterior door/frame surfaces if visible debris prevents closure; do not force or adjust a latch.",
      "Look at the external plug/outlet only. Do not touch anything hot, wet, loose, damaged or sparking; do not test outlet wiring.",
    ], [
      { label: "Yes — normal door closure and power connection are confirmed", nextNodeId: "r-no-heat-service" },
      { label: "No — damaged connection, abnormal door/latch, or unsafe outlet", nextNodeId: "r-electrical-service" },
    ], microwaveExternalPowerRefs, 5),
    "r-panasonic-hv-service": pro("r-panasonic-hv-service", "Stop — Panasonic authorized service required", "The cited Panasonic manuals identify H97/H98 as power-supply failure and direct users to an authorized service center. Microwave high-voltage components must never be opened or diagnosed by a homeowner.", "Stop using the microwave and contact Panasonic authorized service for the exact model. Do not open the outer panel, even when unplugged.", [
      "Provide the complete Panasonic model and exact H97/H98 display.",
      "Do not attempt a component reset or repair unless the exact regional manual explicitly directs a safe external action.",
    ], microwavePanasonicManualRefs),
    "r-unsupported-code": pro("r-unsupported-code", "Confirm the code with the exact manufacturer manual", "The reviewed evidence does not support H97/H98 as a common LG/Samsung code or as a universal Panasonic code. Guessing could conceal an internal high-voltage failure.", "Do not use a cross-brand code interpretation. Stop and contact the exact brand's support or authorized service; never open the cabinet.", [
      "Provide the exact brand, full model, region and display text.",
      "Ask the manufacturer to confirm the code before any other action.",
    ], microwaveUnsupportedCodeRefs),
    "r-correct-settings": diy("r-correct-settings", "Correct only the normal control setting", "A visible timer/demo or unintended low-power setting can be corrected with normal controls when supported by the exact manual.", [
      "Select a normal cooking program and intended power level using the exact model manual.",
      "If the microwave still does not heat, stop and request manufacturer/authorized service.",
      "Never open the cabinet, perform an internal test, or adjust/bypass a door interlock.",
    ], microwaveOperatingRefs, 5),
    "r-no-heat-service": pro("r-no-heat-service", "Microwave no-heat condition needs service", "A microwave that remains without heat after normal external settings/door/power checks may have an internal high-voltage fault. No cabinet-level troubleshooting is permitted.", "Stop using the appliance and contact the manufacturer or authorized service. Never open the cabinet, even when unplugged.", [
      "Report the full model, selected normal program/power level and that the door closes normally.",
      "Mention any code or abnormal noise without performing additional internal tests.",
    ], microwaveNoHeatServiceRefs),
    "r-electrical-service": pro("r-electrical-service", "Stop — qualified electrical or appliance service needed", "Damaged, wet, hot, loose or sparking mains connections and abnormal door interlocks are not safe consumer repair tasks.", "Do not touch a hazardous plug/outlet or force the door. Have a qualified electrician or authorized microwave technician address the external electrical/interlock issue.", [
      "Describe the visible condition without touching or dismantling it.",
      "Provide the appliance model and whether the display shows a code.",
    ], microwaveExternalPowerRefs),
  },
  faqs: [
    { question: "Does H97/H98 mean the same thing on LG, Samsung and Panasonic microwaves?", answer: "No shared meaning is verified here. The cited Panasonic manuals apply the codes to named Panasonic models; the LG/Samsung sources reviewed do not establish that mapping for those brands." },
    { question: "Is it safe to open a microwave after unplugging it?", answer: "No. This tree has a strict high-voltage hard stop. Never open the cabinet or attempt internal diagnosis, even when unplugged." },
  ],
});

export const phase3NonWasherDiagnosticTrees: readonly DiagnosticTree[] = [
  lgDryerTree,
  whirlpoolMaytagDryerTree,
  boschSiemensDryerTree,
  samsungFridgeTree,
  whirlpoolKitchenAidFridgeTree,
  geFrigidaireOvenTree,
  microwaveTree,
];
