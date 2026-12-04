import type { DiagnosticTree } from "@/types/diagnostic";

/**
 * LG Front-Load Washer — Error Code UE / uE (Unbalanced Load).
 *
 * The load-redistribution and levelling guidance was checked against official
 * LG support documentation (2026-12-03). The reviewed LG articles describe UE
 * as an unbalanced-load error, but do NOT establish a reliable distinction
 * between lowercase uE and uppercase UE; this tree therefore makes no such
 * distinction.
 *
 * UNVERIFIED ITEMS (see VERIFICATION_TODO.md): model-prefix compatibility,
 * suspension part/cost ranges → flagged needs_review.
 */
export const lgWasherUe: DiagnosticTree = {
  id: "lg-washer-ue",
  slug: "ue-unbalanced-load",
  brand: "lg",
  applianceType: "washer",
  errorCode: "UE",
  symptomKeywords: [
    "ue",
    "ue error",
    "ue code",
    "unbalanced load",
    "washing machine shaking",
    "washer vibrating",
    "loud spin cycle",
    "won't spin",
  ],
  title: "LG Washer UE/uE — Unbalanced Load",
  summary:
    "Step-by-step diagnostic for LG front-load washers showing UE/uE (unbalanced load): redistribute the laundry, check levelling and the floor, look for fitted transit bolts, and inspect suspension — ending in a clear DIY-vs-licensed-pro verdict.",
  compatibleModelPrefixes: [
    { prefix: "WM", seriesName: "LG front-load washer chassis (model numbers starting WM…)", verificationStatus: "needs_review" },
    { prefix: "WT", seriesName: "LG top-load washer chassis (model numbers starting WT…) — uE/Ub also documented for top-loaders", verificationStatus: "needs_review" },
  ],
  difficulty: "easy",
  estimatedTimeMinutes: 20,
  safetyPrerequisites: [
    "No tools needed until the rear-inspection safety gate",
    "Unplug the washer before any rear or internal access",
    "Moving the machine for rear inspection needs two people",
  ],
  lastVerifiedAt: "2026-12-03",
  verificationStatus: "needs_review",
  sources: [
    {
      id: "lg-ue-error-help",
      title: "LG Front Load Washer — How to Resolve a UE (Unbalanced) Error",
      publisher: "LG Electronics (official)",
      documentRef:
        "Official help article (04/18/2025): UE occurs when laundry piles on one side; redistribute the load, aim for about two-thirds drum capacity, and level the washer",
      url: "https://www.lg.com/us/support/help-library/lg-front-load-washer-how-to-resolve-a-ue-error--20154453962404",
      scope: "error_code",
      verificationStatus: "verified",
    },
    {
      id: "lg-ue-troubleshooting",
      title: "LG Front Load Washer — Troubleshooting a UE/Ub Error Code",
      publisher: "LG Electronics (official)",
      documentRef:
        "Official help article (06/01/2026): causes include unbalanced laundry, an unsuitable load amount, and an unlevelled machine; redistribute laundry and adjust the levelling legs",
      url: "https://www.lg.com/us/support/help-library/front-load-washer-troubleshooting-a-ueub-error-code--20151504643089",
      scope: "diagnostic_procedure",
      verificationStatus: "verified",
    },
    {
      id: "lg-install-transit-bolts",
      title: "LG Front Load Washing Machine — Shipping Materials & Vibration",
      publisher: "LG Electronics (official)",
      documentRef:
        "Official help article: remove rear shipping bolts counterclockwise with the supplied wrench, install the four hole caps, retain the bolts for transport, and do not operate with shipping materials fitted",
      url: "https://www.lg.com/nz/support/product-support/troubleshooting/help-library/cs-CT20186046-20151257848320",
      scope: "repair_guidance",
      verificationStatus: "verified",
    },
    {
      id: "lg-level-washer",
      title: "LG Washer — How to Level an LG Front Load Washing Machine",
      publisher: "LG Electronics (official)",
      documentRef:
        "Official help article: loosen the four lock nuts, turn feet clockwise to raise or counterclockwise to lower, check with a level, then tighten the lock nuts",
      url: "https://www.lg.com/us/support/help-library/lg-washer-how-to-level-an-lg-front-load-washing-machine--1337722869465",
      scope: "repair_guidance",
      verificationStatus: "verified",
    },
    {
      id: "lg-mechanical-review",
      title: "LG Washer Service Documentation — Suspension and Tub Assembly",
      publisher: "LG Electronics",
      documentRef:
        "Model-specific service-manual procedures for shock absorbers, tub bearings, and spider arms; these procedures were not verified during this build",
      scope: "diagnostic_procedure",
      verificationStatus: "needs_review",
    },
    {
      id: "lg-compatible-models",
      title: "LG Model Number Compatibility Mapping",
      publisher: "LG Electronics",
      documentRef: "Model number series mapping for UE/Ub applicability",
      scope: "compatible_models",
      verificationStatus: "needs_review",
    },
  ],
  startNodeId: "q-load-redistribute",
  nodes: {
    "q-load-redistribute": {
      id: "q-load-redistribute",
      type: "question",
      title: "Open the door and redistribute the load",
      prompt:
        "Per LG's official guidance, UE means laundry piled on one side of the drum. No tools required — this is the documented first fix.",
      estimatedMinutes: 5,
      toolsRequired: [],
      howToCheck: [
        "Pause/unlock the door and look inside: a single heavy item (duvet, rug, cushion) or a tangled mass bunched to one side is the classic trigger.",
        "Spread the laundry evenly around the drum; for bulky items, add one or two smaller items to balance the weight.",
        "Close the door and restart the spin (or re-run the programme) and watch whether it completes without UE.",
      ],
      options: [
        {
          label: "Load was unbalanced — redistributing it fixed the spin",
          nextNodeId: "r-load-rebalanced",
        },
        {
          label: "Load is balanced but UE keeps returning",
          nextNodeId: "q-leveling-check",
        },
      ],
      sourceRefIds: ["lg-ue-error-help", "lg-ue-troubleshooting"],
      requiresSafetyGate: false,
    },
    "r-load-rebalanced": {
      id: "r-load-rebalanced",
      type: "resolution_diy",
      title: "Rebalance heavy or single items before washing",
      certaintyLevel: "confirmed_fault",
      summary:
        "This matches LG's documented cause exactly: piled-up or single heavy laundry on one side of the drum. The fix is preventive, not mechanical.",
      steps: [
        "Wash duvets, rugs, and pillows with one or two towels so the weight distributes.",
        "Avoid overloading: laundry needs room to tumble and rearrange.",
        "If UE appears occasionally on bulky cycles only, that is expected — pause and redistribute mid-cycle.",
      ],
      toolsRequired: [],
      estimatedMinutes: 5,
      estimatedDiyCost: { USD: { min: 0, max: 0 }, GBP: { min: 0, max: 0 } },
      estimatedProCost: { USD: { min: 110, max: 180 }, GBP: { min: 85, max: 140 } },
      sourceRefIds: ["lg-ue-error-help", "lg-ue-troubleshooting"],
      requiresSafetyGate: false,
    },
    "q-leveling-check": {
      id: "q-leveling-check",
      type: "question",
      title: "Check the machine is level and the floor is stable",
      prompt:
        "LG documents an unlevelled unit as a UE contributor. A washer that rocks transfers the imbalance to the sensors and the drum never settles.",
      estimatedMinutes: 10,
      toolsRequired: ["Spirit level (optional)", "Wrench for lock nuts"],
      howToCheck: [
        "Grip the top rear corners and try to rock the washer diagonally: any movement means a foot is not seated.",
        "Check all four levelling feet touch the floor firmly; the lock nuts on the feet must be tightened against the chassis after adjusting.",
        "Consider the floor: a flexible wooden or bouncy floor amplifies spin imbalance. A dense anti-vibration mat can help where the floor itself is the problem.",
      ],
      options: [
        {
          label: "Machine rocks, a foot is loose, or the floor is bouncy",
          nextNodeId: "r-feet-levelled",
        },
        {
          label: "Machine is solid, level, and feet are locked",
          nextNodeId: "sg-rear-inspection",
        },
      ],
      sourceRefIds: ["lg-ue-troubleshooting", "lg-level-washer"],
      requiresSafetyGate: false,
    },
    "r-feet-levelled": {
      id: "r-feet-levelled",
      type: "resolution_diy",
      title: "Level the washer and lock the feet",
      certaintyLevel: "confirmed_fault",
      summary:
        "An unlevelled machine is an officially documented UE contributor. Levelling is a genuine fix, not cosmetic — the drum needs a rigid reference to balance against.",
      steps: [
        "Use the supplied wrench to loosen the lock nuts on all four levelling feet until the feet can turn.",
        "Turn each foot clockwise to raise that corner or counterclockwise to lower it, checking with a level across the top in both directions.",
        "Rock the washer gently from corner to corner, then tighten all four lock nuts and confirm every foot is firmly on the floor.",
        "Re-run the spin programme with a balanced load and confirm UE is gone.",
      ],
      partName: "Anti-vibration mat (only for flexible floors)",
      toolsRequired: ["Spirit level", "Wrench"],
      estimatedMinutes: 15,
      estimatedDiyCost: { USD: { min: 0, max: 40 }, GBP: { min: 0, max: 32 } },
      estimatedProCost: { USD: { min: 110, max: 180 }, GBP: { min: 85, max: 140 } },
      sourceRefIds: ["lg-ue-troubleshooting", "lg-level-washer"],
      requiresSafetyGate: false,
    },
    "sg-rear-inspection": {
      id: "sg-rear-inspection",
      type: "safety_gate",
      title: "Safety gate: rear and internal inspection",
      warningSummary:
        "The remaining checks involve moving the machine and accessing the rear or underside. Washers weigh 60–90 kg, hold residual water, and internally connect to mains power — the machine must be unplugged and water shut off before any rear work.",
      checklistItems: [
        { id: "lg-unplugged", label: "Washer unplugged from mains power", required: true },
        { id: "lg-water-off", label: "Both water supply valves turned off and hoses depressurised", required: true },
        { id: "lg-two-person", label: "Second person ready to help slide/tilt the machine safely", required: true },
      ],
      nextNodeId: "q-transit-bolts",
    },
    "q-transit-bolts": {
      id: "q-transit-bolts",
      type: "question",
      title: "Check for fitted shipping / transit bolts",
      prompt:
        "LG ships front-loaders with transit bolts that lock the drum for transport. They must be removed before use — a machine run with bolts fitted shakes hard and can trip imbalance errors.",
      estimatedMinutes: 5,
      toolsRequired: ["Socket wrench or spanner"],
      howToCheck: [
        "Look at the rear panel for large bolt heads (usually 3–4) sitting in plastic caps at the corners or across the top of the back.",
        "A fitted transit bolt is obvious: a long, deep-set bolt head that does not sit flush like a normal screw.",
        "If the holes are closed with small plastic caps, the bolts were removed as required.",
      ],
      options: [
        {
          label: "Transit bolts are still fitted",
          description: "Machine has been running with the drum locked to the chassis",
          nextNodeId: "r-bolts-removed",
        },
        {
          label: "Bolts were removed — caps fitted",
          nextNodeId: "q-suspension-check",
        },
      ],
      sourceRefIds: ["lg-install-transit-bolts", "lg-ue-troubleshooting"],
    },
    "r-bolts-removed": {
      id: "r-bolts-removed",
      type: "resolution_diy",
      title: "Remove the transit bolts and test",
      certaintyLevel: "confirmed_fault",
      summary:
        "Running with transit bolts installed is a definitive mechanical explanation for violent vibration and imbalance errors. Removing them is required by LG's installation instructions.",
      steps: [
        "Unscrew each transit bolt fully with a socket wrench and pull it straight out with its plastic sleeve.",
        "Snap the supplied plastic hole caps into the empty holes (keeps dust and pests out).",
        "Store the bolts — they must be refitted if the machine is ever moved house.",
        "Important: if the washer was used for months with bolts fitted, the suspension may be worn — if heavy vibration persists after removal, restart this tree and continue to the suspension check.",
        "Re-run the spin programme and confirm the washer now balances and spins normally.",
      ],
      partName: "None (reuse the supplied hole caps)",
      toolsRequired: ["Socket wrench or spanner"],
      estimatedMinutes: 15,
      estimatedDiyCost: { USD: { min: 0, max: 10 }, GBP: { min: 0, max: 8 } },
      estimatedProCost: { USD: { min: 110, max: 180 }, GBP: { min: 85, max: 140 } },
      sourceRefIds: ["lg-install-transit-bolts"],
    },
    "q-suspension-check": {
      id: "q-suspension-check",
      type: "question",
      title: "Inspect the suspension / shock absorbers",
      prompt:
        "If the documented load, levelling, and shipping-bolt checks do not resolve UE, a model-specific mechanical inspection may be appropriate. This is a visual check only; do not force the tub or remove parts that your service documentation does not make consumer-accessible.",
      estimatedMinutes: 15,
      toolsRequired: ["Flashlight", "Gloves"],
      howToCheck: [
        "Keep the washer unplugged and the water supply off. Do not tilt the machine unless the model-specific instructions permit it and a second person is supporting it.",
        "Using a flashlight, look only at suspension components that are accessible without unapproved disassembly. Note any obviously detached, loose, leaking, or broken part.",
        "Do not infer a bearing or spider-arm failure from a generic hand-spin test. If the drum is loose, grinding, or the fault remains unexplained, stop and arrange a technician assessment.",
      ],
      options: [
        {
          label: "A suspension component is visibly detached or damaged",
          description: "Replacement is model-specific and requires review of the exact service procedure",
          nextNodeId: "r-shocks-replace",
        },
        {
          label: "No obvious suspension damage, but the drum or noise is still abnormal",
          description: "Stop here for a licensed technician rather than guessing at internal repairs",
          nextNodeId: "r-bearing-spider-pro",
        },
      ],
      sourceRefIds: ["lg-ue-troubleshooting", "lg-mechanical-review"],
    },
    "r-shocks-replace": {
      id: "r-shocks-replace",
      type: "resolution_diy",
      title: "Replace the shock absorbers (in pairs)",
      certaintyLevel: "possible_cause",
      summary:
        "A visibly detached or damaged suspension component is a possible mechanical explanation for persistent UE. Replacement is model-specific: confirm the exact service procedure and part numbers before attempting it, or book a technician.",
      steps: [
        "Order parts only after matching the full model number and confirming the service documentation for this exact chassis.",
        "Keep the washer unplugged and the water off. Use only the access method and fastening steps described by that documentation; do not lay the machine down or remove panels on the basis of this generic guide.",
        "Fit the confirmed replacement components in the documented orientation and check that all fasteners and connections are secure.",
        "Restore the machine to its normal upright position, reconnect services, and run a balanced spin test while watching for leaks, movement, or unusual noise.",
        "If the procedure is not clearly consumer-accessible for your model, stop and use the professional-repair option instead.",
      ],
      partName: "Shock absorber kit (paired set, model-matched — verify before ordering)",
      toolsRequired: ["Gloves", "Flashlight", "Socket set", "Second person for tilting"],
      estimatedMinutes: 60,
      estimatedDiyCost: { USD: { min: 40, max: 90 }, GBP: { min: 30, max: 70 } },
      estimatedProCost: { USD: { min: 180, max: 320 }, GBP: { min: 140, max: 260 } },
      sourceRefIds: ["lg-ue-troubleshooting", "lg-mechanical-review"],
    },
    "r-bearing-spider-pro": {
      id: "r-bearing-spider-pro",
      type: "resolution_pro",
      title: "Tub bearing / spider arm failure — Licensed Pro Required",
      certaintyLevel: "possible_cause",
      hazardReason:
        "Confirming and replacing tub bearings requires stripping the inner and outer tub apart — heavy components, specialised pullers, and risk of catastrophic drum failure at high spin speed if reassembled incorrectly. This disassembly class is outside safe DIY scope.",
      summary:
        "A loose, grinding, or rumbling drum after the documented load, levelling, and shipping-bolt checks needs model-specific mechanical assessment. This tree does not provide tub-disassembly instructions; a technician should determine whether a bearing, spider arm, or another internal component is involved.",
      whatToTellTechnician: [
        "Model is an LG front-load washer repeatedly showing UE after the load was rebalanced.",
        "Machine confirmed level with locked feet and no fitted transit bolts.",
        "Shock absorbers inspected: intact and matched.",
        "Drum feels loose or grinds/rumbles when spun by hand.",
        "Suspect tub bearing or spider arm — please assess repair vs replacement economics.",
      ],
      estimatedProCost: { USD: { min: 300, max: 600 }, GBP: { min: 250, max: 500 } },
      sourceRefIds: ["lg-ue-troubleshooting", "lg-mechanical-review"],
    },
  },
  faqs: [
    {
      question: "What does UE mean on an LG washer?",
      answer:
        "LG's official help articles describe UE as an unbalanced-load error. They recommend redistributing the laundry, using an appropriate load size (about two-thirds of the drum), and checking that the washer is level. The reviewed articles do not establish a universal distinction between lowercase uE and uppercase UE.",
    },
    {
      question: "Why does my LG washer shake violently and show UE?",
      answer:
        "The most common documented causes are piled-up laundry on one side, an unlevelled machine, or fitted transit bolts. Persistent shaking after those are ruled out points to worn shock absorbers or tub bearing wear.",
    },
    {
      question: "Can I replace LG washer shock absorbers myself?",
      answer:
        "On many models it is a realistic advanced DIY job — but only with the machine unplugged, water off, and a second person to help tilt it, and the replacements must be fitted as a matched pair. If you are unsure, the pro repair cost estimate in this tree is worth comparing.",
    },
  ],
};
