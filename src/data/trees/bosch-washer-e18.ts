import type { DiagnosticTree } from "@/types/diagnostic";

/**
 * Bosch Front-Load Washer — Error Code E18 (Drainage / Pump Time Exceeded).
 *
 * Core error-code definition verified against official Bosch support
 * documentation (2026-12-03): "no drainage of water; reasons might be a
 * blocked pump or kinked drain hose".
 *
 * UNVERIFIED ITEMS (see VERIFICATION_TODO.md): model-prefix compatibility,
 * drain-height figures, part/cost ranges → all flagged needs_review.
 */
export const boschWasherE18: DiagnosticTree = {
  id: "bosch-washer-e18",
  slug: "e18-not-draining",
  brand: "bosch",
  applianceType: "washer",
  errorCode: "E18",
  symptomKeywords: [
    "e18",
    "e18 error",
    "not draining",
    "won't drain",
    "water left in drum",
    "drain fault",
    "pump fault",
  ],
  title: "Bosch Washer E18 — Not Draining",
  summary:
    "Step-by-step diagnostic for Bosch front-load washers showing E18 (drainage fault): check the drain hose, clean the pump filter/coin trap, inspect the pump impeller, and determine whether the drain pump or an internal electrical fault is to blame.",
  compatibleModelPrefixes: [
    { prefix: "WAT28", seriesName: "Serie 6 front-load washers (E-Nr starting WAT28…)", verificationStatus: "needs_review" },
    { prefix: "WAN28", seriesName: "Serie 4 front-load washers (E-Nr starting WAN28…)", verificationStatus: "needs_review" },
    { prefix: "WGG", seriesName: "Serie 8 / newer front-load washers (E-Nr starting WGG…)", verificationStatus: "needs_review" },
  ],
  difficulty: "moderate",
  estimatedTimeMinutes: 25,
  safetyPrerequisites: [
    "Unplug the washer from mains power before any physical inspection",
    "Turn off both water supply valves",
    "Have towels and a shallow pan ready — residual water will spill",
  ],
  lastVerifiedAt: "2026-12-03",
  verificationStatus: "needs_review",
  sources: [
    {
      id: "bosch-e18-support",
      title: "E18 in the display — Bosch Home Appliances Support",
      publisher: "BSH Home Appliances Group (official)",
      documentRef:
        "Official support article: E18 means no drainage of water; reasons might be a blocked pump or a kinked drain hose; clean the filter and check the hose",
      url: "https://www.bosch-home.com/us/owner-support/get-support/e18-in-display",
      scope: "error_code",
      verificationStatus: "verified",
    },
    {
      id: "bosch-owner-manual-error-codes",
      title: "Bosch Front-Load Washer Owner Manual — Error Codes & Drain Pump Filter Cleaning",
      publisher: "BSH Home Appliances Group",
      documentRef:
        "Owner manual sections: error-code table and the pump-filter / service-flap cleaning procedure",
      scope: "diagnostic_procedure",
      verificationStatus: "needs_review",
    },
    {
      id: "bosch-filter-cleaning",
      title: "How to Clean Your Washer's Filter — Bosch Home Appliances Support",
      publisher: "BSH Home Appliances Group (official)",
      documentRef:
        "Official support article: disconnect power, open the service flap, drain the tube, unscrew the pump cover and lint filter, check for foreign objects, and verify that the impeller can turn freely",
      url: "https://www.bosch-home.com/us/owner-support/get-support/cleaning-the-washing-machine-filter",
      scope: "diagnostic_procedure",
      verificationStatus: "verified",
    },
    {
      id: "bosch-install-drain-hose",
      title: "Bosch Washer Installation Instructions — Drain Hose Routing & Height",
      publisher: "BSH Home Appliances Group",
      documentRef: "Installation manual section: drain hose routing, max drain height, standpipe requirements",
      scope: "repair_guidance",
      verificationStatus: "needs_review",
    },
    {
      id: "bosch-compatible-models",
      title: "Bosch Model Number (E-Nr) Compatibility Mapping",
      publisher: "BSH Home Appliances Group",
      documentRef: "E-Nr plate location and model-family mapping for E18 applicability",
      scope: "compatible_models",
      verificationStatus: "needs_review",
    },
  ],
  startNodeId: "sg-power-water",
  nodes: {
    "sg-power-water": {
      id: "sg-power-water",
      type: "safety_gate",
      title: "Safety first: power and water off",
      warningSummary:
        "Every remaining step involves opening the machine or handling hoses. Unplug the washer from the wall socket (do not rely on the power button), turn off both water supply valves, and get towels plus a shallow pan — the pump filter can release several litres of water. Bosch warns that leaking water may be very hot and can scald; let the machine cool before opening the pump area.",
      checklistItems: [
        { id: "sg-unplugged", label: "Washer unplugged from mains power", required: true },
        { id: "sg-water-off", label: "Both water supply valves turned off", required: true },
        { id: "sg-pan-ready", label: "Towels and a shallow pan placed under the service flap", required: true },
      ],
      nextNodeId: "q-hose-kink",
    },
    "q-hose-kink": {
      id: "q-hose-kink",
      type: "question",
      title: "Check the drain hose behind the machine",
      prompt: "E18 is a drainage fault. The cheapest cause to rule out first is a kinked, crushed, or poorly routed drain hose.",
      estimatedMinutes: 5,
      toolsRequired: [],
      howToCheck: [
        "Pull the washer forward carefully (it is heavy — get help if needed) and find the corrugated drain hose running from the rear into the standpipe or utility sink.",
        "Follow the full length of the hose and look for sharp bends, kinks, or crush points, especially where the machine has been pushed against the wall.",
        "Confirm the hose is not routed higher than the height limit stated in your manual's installation section, and that the end is not pushed too far down the standpipe (a sealed siphon blocks drainage).",
      ],
      options: [
        {
          label: "Found a kink, crush point, or bad routing",
          description: "The hose is visibly deformed, bent sharply, or ends below the water trap",
          nextNodeId: "r-hose-kink-cleared",
        },
        {
          label: "Hose looks correct along its full length",
          nextNodeId: "q-filter-check",
        },
      ],
      sourceRefIds: ["bosch-e18-support", "bosch-install-drain-hose"],
    },
    "r-hose-kink-cleared": {
      id: "r-hose-kink-cleared",
      type: "resolution_diy",
      title: "Clear the drain hose obstruction",
      certaintyLevel: "confirmed_fault",
      summary:
        "A kinked or crushed hose directly matches the officially documented E18 cause 'kinked drain hose'. Straighten or replace the hose so water can flow freely to the standpipe.",
      steps: [
        "Straighten the hose and re-route it so it has gentle curves with no sharp bends and is not squashed behind the machine.",
        "If the hose is cracked, split, or stays deformed, replace it with a hose of the same diameter and length.",
        "Reconnect everything, restore power and water, and run a Rinse/Drain or short programme to confirm the machine drains completely and E18 does not reappear.",
      ],
      partName: "Drain hose (only if damaged)",
      toolsRequired: [],
      estimatedMinutes: 15,
      estimatedDiyCost: { USD: { min: 0, max: 35 }, GBP: { min: 0, max: 30 } },
      estimatedProCost: { USD: { min: 110, max: 180 }, GBP: { min: 85, max: 140 } },
      sourceRefIds: ["bosch-e18-support", "bosch-install-drain-hose"],
    },
    "q-filter-check": {
      id: "q-filter-check",
      type: "question",
      title: "Clean the pump filter / coin trap",
      prompt:
        "The officially documented E18 remedy is cleaning the blocked pump filter. On Bosch front-loaders it sits behind the rectangular service flap at the bottom-front of the machine.",
      estimatedMinutes: 10,
      toolsRequired: ["Towels", "Shallow pan"],
      howToCheck: [
        "Open the service flap at the bottom-front. If your model has an emergency drain hose beside the filter, drain it into the pan first; otherwise expect water when the filter opens.",
        "Place the pan under the filter, turn the large filter cap slowly anti-clockwise, and let the residual water drain out before removing it fully.",
        "Remove lint, coins, hair clips, wire from underwired bras, and any hard objects from the filter and its housing; rinse the filter under a tap.",
        "Check the threads and rubber seal are clean and undamaged before screwing the filter back in firmly (hand-tight — do not overtighten).",
      ],
      options: [
        {
          label: "Found debris, coins, or lint — filter was blocked",
          nextNodeId: "r-filter-cleaned",
        },
        {
          label: "Filter and housing were already clean",
          nextNodeId: "q-impeller-check",
        },
      ],
      sourceRefIds: ["bosch-e18-support", "bosch-filter-cleaning"],
    },
    "r-filter-cleaned": {
      id: "r-filter-cleaned",
      type: "resolution_diy",
      title: "Run a test cycle after cleaning the filter",
      certaintyLevel: "confirmed_fault",
      summary:
        "A blocked pump filter is the most common documented cause of E18. With the debris removed, a drain test should confirm the fix.",
      steps: [
        "Screw the filter back in hand-tight and close the service flap.",
        "Restore power and water, then run a Rinse/Drain or short programme.",
        "Watch one full drain: water should flow strongly from the drain hose with no E18. If the code returns, restart this tree and continue to the impeller check.",
      ],
      toolsRequired: [],
      estimatedMinutes: 10,
      estimatedDiyCost: { USD: { min: 0, max: 15 }, GBP: { min: 0, max: 12 } },
      estimatedProCost: { USD: { min: 110, max: 180 }, GBP: { min: 85, max: 140 } },
      sourceRefIds: ["bosch-e18-support", "bosch-filter-cleaning"],
    },
    "q-impeller-check": {
      id: "q-impeller-check",
      type: "question",
      title: "Inspect the drain pump impeller",
      prompt:
        "With the filter out, the drain pump impeller is exposed. A jammed or broken impeller matches the official 'blocked pump' cause of E18.",
      estimatedMinutes: 10,
      toolsRequired: ["Flashlight"],
      howToCheck: [
        "Shine a flashlight into the pump housing behind the filter opening.",
        "Check whether the impeller wheel can turn freely, as Bosch's pump-cleaning guidance requires. Do not force it or put your fingers into the housing; use a flashlight and note any obstruction.",
        "Look for broken or missing impeller vanes, and for objects wedged under the impeller (glass shards, bra wires, buttons).",
        "Remove any obstruction carefully — the housing edges can be sharp; wear gloves if available.",
      ],
      options: [
        {
          label: "Found an obstruction or damaged impeller vanes",
          nextNodeId: "r-impeller-cleared",
        },
        {
          label: "Impeller spins normally and is undamaged",
          nextNodeId: "q-pump-retest",
        },
      ],
      sourceRefIds: ["bosch-e18-support", "bosch-filter-cleaning"],
    },
    "r-impeller-cleared": {
      id: "r-impeller-cleared",
      type: "resolution_diy",
      title: "Reassemble and test after clearing the impeller",
      certaintyLevel: "confirmed_fault",
      summary:
        "A freed or cleaned impeller matches the officially documented 'blocked pump' cause. A drain test confirms whether the pump still performs.",
      steps: [
        "Remove only an obstruction that is visible and safely accessible with tools; do not force the impeller. Confirm the impeller wheel can turn freely.",
        "Refit the filter hand-tight, close the service flap, and restore power and water.",
        "Run a Rinse/Drain programme and confirm full drainage with no E18. If the pump now runs weakly or the code returns, continue this tree to the pump electrical test.",
      ],
      toolsRequired: ["Flashlight"],
      estimatedMinutes: 15,
      estimatedDiyCost: { USD: { min: 0, max: 15 }, GBP: { min: 0, max: 12 } },
      estimatedProCost: { USD: { min: 110, max: 180 }, GBP: { min: 85, max: 140 } },
      sourceRefIds: ["bosch-e18-support", "bosch-filter-cleaning"],
    },
    "q-pump-retest": {
      id: "q-pump-retest",
      type: "question",
      title: "Electrical test: does the pump actually run?",
      prompt:
        "Hose and pump path are clear but E18 persists. Listen to the pump during a drain phase: a silent pump points to a failed pump motor; a humming pump with no drainage points to a seized impeller; both usually mean pump replacement.",
      estimatedMinutes: 10,
      toolsRequired: [],
      howToCheck: [
        "Refit the filter, close the flap, restore power and water, and select a Rinse/Drain (or shortest) programme.",
        "Crouch near the bottom-front where the pump sits and listen right after the wash phase: you should hear a distinct whirring pump sound and see water leaving the drain hose.",
        "A pump that stays completely silent, or hums for a few seconds then stops with water still standing, indicates a failed or seized pump.",
      ],
      options: [
        {
          label: "Pump is silent or hums but nothing drains",
          description: "Electrical or mechanical pump failure — replacement is typically a DIY-capable job",
          nextNodeId: "r-pump-replace",
        },
        {
          label: "Pump runs and drains but E18 still appears (or fault is intermittent)",
          description: "Suggests wiring, sensor, or control-module faults that require a licensed technician",
          nextNodeId: "r-wiring-control-pro",
        },
      ],
      sourceRefIds: ["bosch-owner-manual-error-codes", "bosch-e18-support"],
    },
    "r-pump-replace": {
      id: "r-pump-replace",
      type: "resolution_diy",
      title: "Replace the drain pump",
      certaintyLevel: "possible_cause",
      summary:
        "A silent or humming-but-not-pumping pump strongly suggests drain pump failure — the next most likely cause after all documented cheap checks are clear. Order the correct pump using the E-Nr from the rating plate inside the door frame, or have a technician do the swap.",
      steps: [
        "Unplug the washer again and shut off the water before ordering or starting any replacement.",
        "Order the replacement drain pump using the machine's E-Nr / model number from the rating plate — pumps differ by platform, so exact matching matters.",
        "Drain residual water through the emergency drain hose. Access the pump only using the model-specific service procedure; do not lay the washer on its side or remove additional panels unless that procedure explicitly permits it.",
        "If the documented procedure allows pump replacement from the service opening, disconnect the pump wiring and hose connections, fit the model-matched replacement, and restore all seals and clamps. Otherwise stop and book a licensed technician.",
        "Run a full Rinse/Drain test and check for leaks before returning the washer to service.",
        "Keep the old pump until the new one is confirmed working.",
      ],
      partName: "Drain pump (match E-Nr / model — verify before ordering)",
      toolsRequired: ["Screwdriver", "Pliers", "Towels", "Second person for tilting the machine"],
      estimatedMinutes: 45,
      estimatedDiyCost: { USD: { min: 30, max: 70 }, GBP: { min: 25, max: 60 } },
      estimatedProCost: { USD: { min: 150, max: 250 }, GBP: { min: 120, max: 200 } },
      sourceRefIds: ["bosch-owner-manual-error-codes", "bosch-e18-support"],
    },
    "r-wiring-control-pro": {
      id: "r-wiring-control-pro",
      type: "resolution_pro",
      title: "Wiring harness or control module fault — Licensed Pro Required",
      certaintyLevel: "possible_cause",
      hazardReason:
        "Diagnosing the wiring harness or control module requires probing circuits inside a machine connected to mains voltage, and control-module testing/replacement is an internal electrical repair. This is exactly the class of work FaultFlow hard-stops for DIY.",
      summary:
        "When the pump path is fully clear and the pump motor runs, an intermittent drain fault typically points to the wiring harness, flow/pressure sensing, or the control module. A licensed appliance technician should diagnose and replace these components.",
      whatToTellTechnician: [
        "Model is a Bosch front-load washer showing E18 (drainage time exceeded).",
        "Drain hose was checked for kinks and correct routing.",
        "Pump filter/coin trap was removed and cleaned; no debris found.",
        "Drain pump impeller spins freely with no damage.",
        "During a drain phase the pump motor runs and drains normally, yet E18 still appears.",
        "Suspect wiring harness, level sensor, or control module.",
      ],
      estimatedProCost: { USD: { min: 180, max: 350 }, GBP: { min: 140, max: 280 } },
      sourceRefIds: ["bosch-owner-manual-error-codes", "bosch-e18-support"],
    },
  },
  faqs: [
    {
      question: "What does E18 mean on a Bosch washing machine?",
      answer:
        "Per Bosch's official support documentation, E18 indicates no drainage of water — the most common reasons are a blocked pump or a kinked drain hose.",
    },
    {
      question: "Can I fix an E18 error myself?",
      answer:
        "Often yes. Bosch's own guidance covers the cheap checks: inspect the drain hose for kinks and clean the pump filter behind the service flap. Pump replacement is also commonly DIY-capable; wiring and control-module faults should be left to a licensed technician.",
    },
    {
      question: "When should I call a technician for E18?",
      answer:
        "Call a professional if the drain pump runs and drains normally but E18 still appears, or if the fault is intermittent — that pattern points to wiring, sensor, or control-module problems that require live-circuit diagnosis.",
    },
  ],
};
