import type { DiagnosticTree } from "@/types/diagnostic";

/**
 * Whirlpool Dishwasher — Not Draining (standing water; Clean light may blink).
 *
 * Verified against official Whirlpool product help (2026-12-03): a flashing
 * Clean light is an error-code communication — Whirlpool instructs owners to
 * count the flashes in each part of a two-part sequence and look the pattern
 * up. The public articles do not provide a universal cause list or reset
 * procedure, so this tree treats "standing water / not draining" as the
 * primary symptom and never infers a repair from the blink pattern alone.
 *
 * UNVERIFIED ITEMS (see VERIFICATION_TODO.md): model prefixes, high-loop
 * height figures, part/cost ranges → flagged needs_review.
 */
export const whirlpoolDishwasherNotDraining: DiagnosticTree = {
  id: "whirlpool-dishwasher-not-draining",
  slug: "not-draining-clean-light-blinking",
  brand: "whirlpool",
  applianceType: "dishwasher",
  symptomKeywords: [
    "not draining",
    "standing water",
    "water in bottom",
    "won't drain",
    "clean light blinking",
    "clean light flashing",
    "drain problem",
  ],
  title: "Whirlpool Dishwasher — Not Draining / Standing Water",
  summary:
    "Step-by-step diagnostic for a Whirlpool dishwasher with standing water: interpret a blinking Clean light (count the flashes, per Whirlpool), clear the garbage-disposal knockout and air gap, clean the filter and sump, check the drain hose, then decide between a drain-pump DIY replacement and a licensed technician.",
  compatibleModelPrefixes: [
    { prefix: "WDF", seriesName: "Whirlpool dishwasher chassis (model numbers starting WDF…)", verificationStatus: "needs_review" },
    { prefix: "WDT", seriesName: "Whirlpool dishwasher chassis (model numbers starting WDT…)", verificationStatus: "needs_review" },
  ],
  difficulty: "moderate",
  estimatedTimeMinutes: 30,
  safetyPrerequisites: [
    "Switch off power at the breaker or unplug before reaching under the sink or into the sump",
    "Turn off the water supply valve under the sink",
    "Have towels ready — grey water will spill from the sump and hose",
  ],
  lastVerifiedAt: "2026-12-03",
  verificationStatus: "needs_review",
  sources: [
    {
      id: "wp-clean-light-flashing",
      title: "Clean Light Flashing – Dishwasher — Whirlpool Product Help",
      publisher: "Whirlpool Corporation (official)",
      documentRef:
        "Official help article: a flashing Clean light is an error-code communication; count the flashes, pause, then the second set, and read the pattern",
      url: "https://producthelp.whirlpool.com/Dishwashers/Dishwasher/Error_Code_or_Flashing_Lights/Beeping%2F%2FFlashing/Clean_Light_Flashing_-_Dishwasher",
      scope: "error_code",
      verificationStatus: "verified",
    },
    {
      id: "wp-error-codes-reading",
      title: "Dishwasher Error Codes – Reading — Whirlpool Product Help",
      publisher: "Whirlpool Corporation (official)",
      documentRef: "Official reference for reading two-part flash sequences into error codes",
      url: "https://producthelp.whirlpool.com/Dishwashers/Product_Info/Dishwasher_Product_Assistance/Dishwasher_Error_Codes_-_Reading",
      scope: "error_code",
      verificationStatus: "verified",
    },
    {
      id: "wp-care-filter-cleaning",
      title: "Dishwasher Not Draining — Filter, Sump & Drain Path Checks — Whirlpool Product Help",
      publisher: "Whirlpool Corporation",
      documentRef:
        "Official Product Help article: frequent causes include a clogged filter, sump debris, a kinked/blocked drain hose, disposal or sink-connection problems, and a jammed drain pump; includes filter, hose, and high-loop checks",
      url: "https://producthelp.whirlpool.com/Dishwashers/Product_Info/Dishwasher_Product_Assistance/Dishwasher_Not_Draining",
      scope: "diagnostic_procedure",
      verificationStatus: "verified",
    },
    {
      id: "wp-water-remain",
      title: "Not Draining — Water Remains at End of Cycle — Whirlpool Product Help",
      publisher: "Whirlpool Corporation (official)",
      documentRef:
        "Official Product Help article: a small amount of water around the filter is normal to keep seals from drying; check the disposer knockout plug, debris, air gap, and detergent type",
      url: "https://producthelp.whirlpool.com/Dishwashers/Dishwasher/Cycle_Concerns/Not_Draining%2F%2FWater_Remains/Not_Draining_-_Water_Remain_at_End_of_Cycle_-_Dishwasher",
      scope: "diagnostic_procedure",
      verificationStatus: "verified",
    },
    {
      id: "wp-install-drain-hose",
      title: "Whirlpool Dishwasher Installation Instructions — Drain Hose High Loop / Air Gap",
      publisher: "Whirlpool Corporation",
      documentRef: "Installation manual: drain hose high-loop / air-gap requirements and connection to garbage disposal",
      scope: "repair_guidance",
      verificationStatus: "needs_review",
    },
    {
      id: "wp-compatible-models",
      title: "Whirlpool Model Number Compatibility Mapping",
      publisher: "Whirlpool Corporation",
      documentRef: "Model number series mapping for drain-fault applicability",
      scope: "compatible_models",
      verificationStatus: "needs_review",
    },
  ],
  startNodeId: "q-clean-light-pattern",
  nodes: {
    "sg-power-water": {
      id: "sg-power-water",
      type: "safety_gate",
      title: "Safety first: power and water off",
      warningSummary:
        "The checks below involve reaching under the sink and into the sump. Switch off power at the breaker or unplug the dishwasher, turn off the dishwasher's water supply valve under the sink, and keep towels within reach — the sump and drain hose hold grey water.",
      checklistItems: [
        { id: "wp-power-off", label: "Power off at the breaker or dishwasher unplugged", required: true },
        { id: "wp-water-off", label: "Dishwasher water supply valve under the sink turned off", required: true },
        { id: "wp-towels", label: "Towels and a shallow pan ready for spillage", required: true },
      ],
      nextNodeId: "q-drain-path",
    },
    "q-clean-light-pattern": {
      id: "q-clean-light-pattern",
      type: "question",
      title: "Observe the Clean light — is it blinking?",
      prompt:
        "Whirlpool's official documentation describes a flashing Clean light as an error-code communication: count the first set of rapid flashes (the Function number), then the set after a short pause (the Error number). For example, 7 flashes, a pause, then 1 flash is F7-E1. Observe the display in its normal powered state; do not open any panels for this step.",
      estimatedMinutes: 3,
      toolsRequired: [],
      howToCheck: [
        "Look at the control panel: is the Clean light steady or blinking?",
        "If blinking, count the rapid flashes before the short pause, then the flashes after it. A longer pause follows before the sequence repeats.",
        "Write the two-part pattern down (for example, F7-E1). Whirlpool's public page explains how to read it but does not provide a universal list of causes or a reset procedure; do not assume a drain fault from the blink pattern alone.",
        "Choose the standing-water path below if water remains in the tub. If there is no standing water and only the light is blinking, use the technician path and share the pattern.",
      ],
      options: [
        {
          label: "Standing water is present (with or without a blinking Clean light)",
          description: "Continue to the power/water safety gate before physical drainage checks",
          nextNodeId: "sg-power-water",
        },
        {
          label: "No standing water — only a blinking Clean light",
          description: "The code needs model-specific interpretation; do not guess at electrical repairs",
          nextNodeId: "r-flash-code-pro",
        },
      ],
      sourceRefIds: ["wp-clean-light-flashing", "wp-error-codes-reading"],
      requiresSafetyGate: false,
    },
    "r-flash-code-pro": {
      id: "r-flash-code-pro",
      type: "resolution_pro",
      title: "Blinking Clean light without standing water — Licensed Pro Required",
      certaintyLevel: "possible_cause",
      hazardReason:
        "Whirlpool's public documentation explains how to read the F–E flash sequence but does not provide a universal DIY repair for it. Interpreting the code and testing internal electrical components must follow model-specific service procedures; live electrical testing is outside DIY scope.",
      summary:
        "If the tub is empty and the Clean light keeps flashing, record the two-part Function–Error pattern and arrange model-specific service. Do not treat the light as proof of a drainage or heating fault without the manufacturer's code definition.",
      whatToTellTechnician: [
        "The dishwasher has a blinking Clean light but no standing water in the tub.",
        "The observed two-part flash pattern is ___ (Function flashes, pause, Error flashes; for example F7-E1).",
        "Please identify the code for this exact model and advise on the safe repair path.",
      ],
      estimatedProCost: { USD: { min: 100, max: 300 }, GBP: { min: 80, max: 240 } },
      sourceRefIds: ["wp-clean-light-flashing", "wp-error-codes-reading"],
    },
    "q-drain-path": {
      id: "q-drain-path",
      type: "question",
      title: "Check the garbage disposal / air gap drain path",
      prompt:
        "Whirlpool dishwashers drain through the sink's drain system. A full garbage disposal, a newly installed disposal with its knockout plug still in place, or a blocked air gap are the cheapest and most common causes of standing water.",
      estimatedMinutes: 5,
      toolsRequired: ["Screwdriver (for air gap cap)", "Towels"],
      howToCheck: [
        "If the dishwasher drains into a garbage disposal: run the disposal for 15–20 seconds with water flowing to clear any blockage in the shared path.",
        "If the disposal was recently replaced: the knockout plug inside its dishwasher inlet is the classic cause — check that it was knocked out before the hose was clamped on.",
        "If you have an air gap cylinder beside the faucet: unscrew its cap, lift out the inner diverter, and clear any debris inside.",
        "Look for water backing up out of the air gap or disposal inlet while someone else briefly drains a sink — backup means the sink-side path is blocked.",
      ],
      options: [
        {
          label: "Disposal was full, knockout plug was in place, or air gap was blocked",
          nextNodeId: "r-drain-path-cleared",
        },
        {
          label: "Sink-side drain path is clear",
          nextNodeId: "q-filter-sump",
        },
      ],
      sourceRefIds: ["wp-care-filter-cleaning", "wp-water-remain"],
    },
    "r-drain-path-cleared": {
      id: "r-drain-path-cleared",
      type: "resolution_diy",
      title: "Retest drainage after clearing the sink-side path",
      certaintyLevel: "confirmed_fault",
      summary:
        "A blocked disposal, forgotten knockout plug, or debris-filled air gap definitively explains standing water. Clearing it should restore drainage.",
      steps: [
        "With the blockage removed, restore power and water.",
        "Run a rinse-only cycle or use the dishwasher's drain/cancel function.",
        "Watch the end of the cycle: the sump should empty completely. If water still stands, restart this tree and continue to the filter check.",
      ],
      toolsRequired: [],
      estimatedMinutes: 10,
      estimatedDiyCost: { USD: { min: 0, max: 10 }, GBP: { min: 0, max: 8 } },
      estimatedProCost: { USD: { min: 100, max: 160 }, GBP: { min: 80, max: 130 } },
      sourceRefIds: ["wp-care-filter-cleaning", "wp-water-remain"],
    },
    "q-filter-sump": {
      id: "q-filter-sump",
      type: "question",
      title: "Clean the filter and inspect the sump",
      prompt:
        "With the sink path clear, the dishwasher's own filter and sump are next. Food debris, glass shards, and labels collect at the sump and starve the pump of flow.",
      estimatedMinutes: 10,
      toolsRequired: ["Gloves", "Towels", "Old toothbrush"],
      howToCheck: [
        "Remove the lower rack. Twist the upper filter counterclockwise and lift it out, then lift out the lower filter as described in the official drain-troubleshooting procedure.",
        "Rinse the filters under warm water with a soft brush; do not use abrasive pads. Inspect the sump with a flashlight for food, seeds, toothpicks, glass, or other debris.",
        "Remove only debris you can see and reach safely with gloves or a utensil; never reach blindly into the sump.",
        "Refit the lower filter so it sits flat and lock the upper filter clockwise before running a short rinse cycle.",
      ],
      options: [
        {
          label: "Found debris, a greased filter, or objects in the sump",
          nextNodeId: "r-sump-cleaned",
        },
        {
          label: "Filter and sump are clean",
          nextNodeId: "q-drain-hose",
        },
      ],
      sourceRefIds: ["wp-care-filter-cleaning"],
    },
    "r-sump-cleaned": {
      id: "r-sump-cleaned",
      type: "resolution_diy",
      title: "Retest drainage after cleaning filter and sump",
      certaintyLevel: "confirmed_fault",
      summary:
        "A blocked filter or sump is a definitive, documented maintenance cause of standing water. A retest confirms the fix.",
      steps: [
        "Refit the filter assembly so it locks securely, and restore power and water.",
        "Run a rinse-only or drain/cancel cycle.",
        "Confirm the sump empties fully. If water still stands, restart this tree and continue to the drain-hose check.",
      ],
      toolsRequired: ["Gloves"],
      estimatedMinutes: 15,
      estimatedDiyCost: { USD: { min: 0, max: 10 }, GBP: { min: 0, max: 8 } },
      estimatedProCost: { USD: { min: 100, max: 160 }, GBP: { min: 80, max: 130 } },
      sourceRefIds: ["wp-care-filter-cleaning"],
    },
    "q-drain-hose": {
      id: "q-drain-hose",
      type: "question",
      title: "Check the drain hose and its routing",
      prompt:
        "The corrugated drain hose from the dishwasher to the sink can kink behind the machine, sag without a high loop (letting sink water siphon back), or clog internally.",
      estimatedMinutes: 15,
      toolsRequired: ["Screwdriver or pliers (hose clamp)", "Towels", "Shallow pan"],
      howToCheck: [
        "Behind the dishwasher and under the sink, follow the drain hose: look for sharp kinks, crushes, or sagging where it passes the cabinet wall.",
        "Confirm the hose rises into a secured high loop under the counter, or that an air gap is clear and working. A hose that sits too low can let water flow back into the tub.",
        "With power off, place a pan under the connection, loosen the clamp, and detach the hose at the sink end. Flush it with warm water; do not use sharp tools to clear a clog.",
        "Check the tailpiece, trap, and nearby plumbing for buildup, then reattach the hose snugly and restore the high loop before testing.",
      ],
      options: [
        {
          label: "Hose is kinked, clogged, sagging, or the sink connection is blocked",
          nextNodeId: "r-hose-cleared",
        },
        {
          label: "Hose flows freely and routing is correct",
          nextNodeId: "q-pump-listen",
        },
      ],
      sourceRefIds: ["wp-care-filter-cleaning", "wp-water-remain"],
    },
    "r-hose-cleared": {
      id: "r-hose-cleared",
      type: "resolution_diy",
      title: "Restore or replace the drain hose",
      certaintyLevel: "confirmed_fault",
      summary:
        "A kinked, sagging, or clogged hose, or a blocked sink connection, can prevent the dishwasher from draining. Restoring free flow and the documented high-loop or air-gap arrangement addresses that cause.",
      steps: [
        "Flush the hose with warm water and clear the sink connection. If the hose is cracked, collapsed, or cannot be cleared, obtain the correct replacement for the model.",
        "Reconnect with a secure clamp and restore the high loop or air-gap arrangement described in the installation documentation.",
        "Restore power and water and run a short drain/rinse cycle: the sump should empty apart from the small normal amount around the filter.",
        "If drainage is still weak or water returns, restart this tree and continue to the pump test.",
      ],
      partName: "Dishwasher drain hose + clamp (only if damaged or collapsed)",
      toolsRequired: ["Screwdriver or pliers", "Towels"],
      estimatedMinutes: 25,
      estimatedDiyCost: { USD: { min: 15, max: 40 }, GBP: { min: 12, max: 32 } },
      estimatedProCost: { USD: { min: 100, max: 160 }, GBP: { min: 80, max: 130 } },
      sourceRefIds: ["wp-install-drain-hose"],
    },
    "q-pump-listen": {
      id: "q-pump-listen",
      type: "question",
      title: "Listen to the drain pump during a retest",
      prompt:
        "Filter, sump, hose, and sink path are all clear. Whirlpool's troubleshooting guidance distinguishes humming without draining (which can indicate a jammed impeller) from no pump sound (which can indicate an electrical or control issue). Listen during a short drain test without opening any panels.",
      estimatedMinutes: 10,
      toolsRequired: [],
      howToCheck: [
        "Reassemble filter and hose, close everything up, and restore power (water can stay off for a drain-only test).",
        "Start a rinse-only or drain/cancel cycle and crouch by the machine right at the start, when the drain pump should engage.",
        "A healthy pump makes a distinct whirring/whooshing sound and pushes water out within seconds.",
        "A pump that hums without draining may have a jammed impeller; a pump with no sound can indicate an electrical or control issue. Treat either as a reason to stop and choose the appropriate resolution below, not as a confirmed parts diagnosis.",
      ],
      options: [
        {
          label: "Pump is silent or hums but no water moves",
          description: "Drain pump replacement — commonly a DIY-capable job with the correct part",
          nextNodeId: "r-pump-replace",
        },
        {
          label: "Pump runs but drainage still fails, faults, or behaves intermittently",
          description: "Wiring or control-board territory — licensed technician required",
          nextNodeId: "r-board-electrical-pro",
        },
      ],
      sourceRefIds: ["wp-care-filter-cleaning", "wp-error-codes-reading"],
    },
    "r-pump-replace": {
      id: "r-pump-replace",
      type: "resolution_diy",
      title: "Replace the dishwasher drain pump",
      certaintyLevel: "possible_cause",
      summary:
        "A humming pump may have a jammed impeller, while a silent pump may have an electrical or control fault. If the accessible filter/sump checks found no obstruction and the exact model documentation supports pump replacement, a failed drain pump is a possible cause; otherwise arrange professional diagnosis.",
      steps: [
        "Before ordering a pump, recheck the accessible filter and sump for an obstruction that could jam the impeller. Order parts only after matching the full model and serial number.",
        "Power off at the breaker and follow the exact model service procedure for access. Do not pull the dishwasher out, remove panels, or disconnect wiring on the basis of this generic guide alone.",
        "If the documented procedure makes pump replacement consumer-accessible, disconnect and replace the pump with the specified seals and clamps, preserving the documented orientation.",
        "Restore power and run a rinse/drain test, checking for leaks and confirming that the sump empties apart from the normal small amount around the filter.",
        "If access requires live electrical testing or unspecified disassembly, stop and book a licensed technician.",
      ],
      partName: "Dishwasher drain pump (model-matched — verify before ordering)",
      toolsRequired: ["Screwdriver", "Pliers", "Towels", "Shallow pan"],
      estimatedMinutes: 45,
      estimatedDiyCost: { USD: { min: 40, max: 90 }, GBP: { min: 30, max: 70 } },
      estimatedProCost: { USD: { min: 140, max: 240 }, GBP: { min: 110, max: 190 } },
      sourceRefIds: ["wp-care-filter-cleaning", "wp-install-drain-hose"],
    },
    "r-board-electrical-pro": {
      id: "r-board-electrical-pro",
      type: "resolution_pro",
      title: "Control board / electrical fault — Licensed Pro Required",
      certaintyLevel: "possible_cause",
      hazardReason:
        "Diagnosing a dishwasher control board or internal wiring means probing circuits fed by mains voltage under a wet kitchen sink. Live-circuit electrical diagnosis and board replacement are hard-stopped for DIY on FaultFlow.",
      summary:
        "When the pump runs but the machine still fails to drain — or faults intermittently, or the Clean light keeps blinking with a stored pattern — the wiring, drain solenoid/check-valve actuator, or control board is suspect. A licensed technician should diagnose it, and your noted flash pattern goes straight to them.",
      whatToTellTechnician: [
        "Model is a Whirlpool dishwasher with standing water after a cycle.",
        "Garbage disposal path, knockout plug, and air gap checked and clear.",
        "Filter and sump cleaned; drain hose verified free-flowing with correct high-loop routing.",
        "Drain pump audibly runs during drain phase.",
        "Clean light blinking pattern noted: ___ (fill your two-part pattern here, e.g., '7-1').",
        "Suspect control board, wiring, or drain actuator.",
      ],
      estimatedProCost: { USD: { min: 180, max: 350 }, GBP: { min: 140, max: 280 } },
      sourceRefIds: ["wp-error-codes-reading", "wp-clean-light-flashing", "wp-care-filter-cleaning"],
    },
  },
  faqs: [
    {
      question: "Why is the Clean light blinking on my Whirlpool dishwasher?",
      answer:
        "Per Whirlpool's official documentation, a flashing Clean light is an error-code communication: count the rapid flashes before the short pause (Function) and after it (Error), then look that pattern up for your model. The public article does not provide a universal cause list or reset procedure, so do not assume it means a drain fault; share the pattern with a technician if needed.",
    },
    {
      question: "Why is there standing water in the bottom of my Whirlpool dishwasher?",
      answer:
        "The most common causes in order of cost: a full garbage disposal or its un-removed knockout plug, a blocked air gap, a dirty filter/sump, a kinked or sagging drain hose, and finally a failed drain pump. This tree walks those in order.",
    },
    {
      question: "A little water in the sump after a cycle is normal?",
      answer:
        "Whirlpool says a small amount of water around the filter is normal to keep the seals from drying, and it drains at the start of the next cycle. Water well above that area or water that remains after the drainage checks is the fault condition this tree addresses.",
    },
  ],
};
