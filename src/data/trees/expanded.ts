import type { ApplianceType, DiagnosticTree, SourceReference } from "@/types/diagnostic";

interface TreeSpec {
  id: string;
  slug: string;
  brand: string;
  applianceType: ApplianceType;
  errorCode?: string;
  title: string;
  summary: string;
  sourceTitle: string;
  publisher: string;
  url: string;
  documentRef: string;
  firstQuestion: string;
  howToCheck: string[];
  yesLabel: string;
  noLabel: string;
  diyTitle: string;
  diySummary: string;
  diySteps: string[];
  proTitle: string;
  proSummary: string;
  hazard: string;
  technicianNotes: string[];
  difficulty: DiagnosticTree["difficulty"];
  estimatedTimeMinutes: number;
  /** Start with a safe external check when no invasive work is offered in this tree. */
  safeFirstCheck?: boolean;
  modelNote: string;
  secondQuestion?: string;
  secondYesLabel?: string;
  secondNoLabel?: string;
  secondCheck?: string[];
  firstYesEnds?: boolean;
  sourceScope?: string;
}

const washerSource = "https://www.samsung.com/us/support/troubleshoot/TSG10000997/";
const washerDrainSource = "https://www.samsung.com/uk/support/home-appliances/how-to-resolve-a-5e-or-5c-error-code-on-a-washing-machine/";
const whirlpoolSource = "https://producthelp.whirlpool.com/Laundry/Washers/Product_Info/Washer_Product_Assistance/What_is_an_F21_or_F02_Error_Code_on_a_Front_Load_Washer";
const maytagSource = "https://producthelp.maytag.com/Laundry/Washers/Front_Load_Washers/Error_Codes/%22F%22_Error_Codes/F5_E2_-_Error_Code";
const haierSource = "https://www.haier.com/ae/service-support/self-service/20150215_83241.shtml";
const mideaWasherSource = "https://www.midea.com/content/dam/midea-aem/us/laundry/front-load-washers/5-2-cu-ft-capacity-front-load-washer-graphite-silver-mlh52s7ags/3.-5.2-Washer-User-manual.pdf";
const hisenseManual = "https://assets.hisense-usa.com/assets/ProductDownloads/363/49ce07547c/HRF254N6TSE_UM.pdf";
const lgFridge = "https://www.lg.com/ca_en/support/product-support/troubleshoot/help-library/cs-CT20098080-1351258076981/";
const samsungDryer = "https://www.samsung.com/uk/support/home-appliances/check-the-information-codes-of-the-dryer/";
const boschDishwasher = "https://www.bosch-home.com/us/owner-support/get-support/support-selfhelp-dishwasher-error-e15";
const geDishwasher = "https://products.geappliances.com/appliance/gea-support-search-content?contentId=17396";
const greeManual = "https://www.greecomfort.com/assets/our-products/livo-plus/documents/livo-plus-service-manual-30k-36k-230v-b.pdf";
const greeE6 = "https://www.greecomfort.com/news-and-events/gree-mini-split-e6-error-code-troubleshooting-guide/";
const mideaVrf = "https://mbt.midea.com/content/dam/midea-aem/mbt/hvac-goods/midea-products-category/vrfs/vrf-idu/one-way-cassette/pdf1.pdf";

const specs: TreeSpec[] = [
  {
    id: "samsung-washer-4c-water-supply-error", slug: "4c-water-supply-error", brand: "samsung", applianceType: "washer", errorCode: "4C / 4E",
    title: "Samsung Washer 4C / 4E — Water Supply", summary: "Check visible water-supply conditions for Samsung washer 4C/4E errors. Check external hose and tap conditions; exact code variants and instructions can depend on model and region.",
    difficulty: "easy", estimatedTimeMinutes: 10,
    sourceTitle: "Samsung washing machine information and error codes", publisher: "Samsung Support", url: washerSource, documentRef: "U.S. support guide: 4C and 4E in the not-filling group; external supply, hose and user-accessible inlet-screen checks.",
    firstQuestion: "Can you identify a visible supply issue, such as a closed tap or kinked hose, that can be corrected without disconnecting anything?", howToCheck: ["Read the washer's exact model number and consult its manual for the correct supply arrangement.", "Without moving the machine, visually check that the hot and cold supply hoses are not sharply bent or crushed.", "Confirm both accessible supply taps are fully open. Do not disconnect hoses as part of this step."], yesLabel: "Yes — a tap is closed or a hose is visibly kinked", noLabel: "No — no visible supply issue is present", diyTitle: "Correct the visible water-supply issue", diySummary: "Samsung's U.S. guide lists the supply taps and hose routing among the checks for its not-filling group.", diySteps: ["Open a closed supply tap or gently remove an accessible kink without stressing the hose.", "Check for leaks while the washer fills. If the error remains, use the model-specific manual or arrange service."], proTitle: "Water inlet diagnosis needed", proSummary: "The external supply looks normal, or the code remains after a safe correction.", hazard: "Internal valve, inlet-screen and electrical diagnosis may require water isolation and appliance disassembly; the exact procedure is model-specific.", technicianNotes: ["Record the full model number and exact displayed code (including spaces or leading characters).", "Report tap position, visible hose condition and whether water enters during a cycle."], modelNote: "Samsung U.S. guide; it does not list affected model families. Confirm the code against your exact model manual."
  },
  {
    id: "samsung-washer-5e-drain-error", slug: "5e-drain-error", brand: "samsung", applianceType: "washer", errorCode: "5E / 5C / SE",
    title: "Samsung Washer 5E / 5C — Drain Error", summary: "Check the drain hose and only the pump-filter steps approved in your exact model manual. Display variants differ; verify the code in the exact model's documentation.",
    difficulty: "moderate", estimatedTimeMinutes: 20,
    sourceTitle: "How to resolve a 5E or 5C error code on a washing machine", publisher: "Samsung UK Support", url: washerDrainSource, documentRef: "UK support guidance for 5E/5C drain faults, drain hose and user-accessible filter checks.",
    firstQuestion: "Can you identify a visible hose kink or a user-accessible pump filter specifically described in your model's manual?", howToCheck: ["Check the exposed drain hose along its visible length for a sharp bend or crushing.", "Use only the owner's manual to confirm whether your exact model has a user-serviceable pump filter; do not open an unfamiliar panel.", "Do not force a locked washer door or open a filter while hot water may remain."], yesLabel: "Yes — a visible kink or manual-described user filter is present", noLabel: "No — no safe external issue is visible", diyTitle: "Address only the manual-described obstruction", diySummary: "The manufacturer provides model-specific user checks; the filter procedure is not universal across Samsung washers.", diySteps: ["If the manual confirms a user-accessible filter, unplug the washer, allow water to cool, prepare towels and a shallow container, then follow that manual's steps exactly.", "If only a hose kink was visible, correct it without disconnecting the hose.", "Stop for leaks, hot water, a stuck filter or a code that returns."], proTitle: "Drain fault requires service", proSummary: "The visible hose is clear or the error persists after the model-approved user check.", hazard: "Residual water, hot water and internal pump parts create spill, scald and electrical hazards.", technicianNotes: ["Record the model number and exact code display.", "Describe hose routing, whether the drum still contains water and any manual-approved filter check."], modelNote: "Samsung UK guidance; the exact display and filter access vary by model. Check the regional code table in your manual."
  },
  {
    id: "whirlpool-washer-f21-long-drain", slug: "f21-long-drain", brand: "whirlpool", applianceType: "washer", errorCode: "F21 / F02",
    title: "Whirlpool Washer F21 — Long Drain", summary: "First checks for the Whirlpool front-load F21/F02 long-drain group. Limit the first pass to the visible drain hose and the model manual's approved filter procedure.",
    difficulty: "moderate", estimatedTimeMinutes: 15,
    sourceTitle: "What is an F21 or F02 Error Code on a Front Load Washer", publisher: "Whirlpool Product Help", url: whirlpoolSource, documentRef: "Product-help article for front-load F21/F02 long-drain error and consumer troubleshooting steps.",
    firstQuestion: "Is the visible drain hose kinked, crushed, or routed contrary to the installation guidance for this exact washer?", howToCheck: ["Without disconnecting anything, inspect the visible hose for crushing, sharp bends or a blocked household drain connection.", "Compare hose routing with the installation guide for the model number on the washer label.", "Do not pull a heavy built-in or stacked appliance forward alone."], yesLabel: "A visible routing issue is present", noLabel: "The hose looks clear and correctly routed", diyTitle: "Correct visible hose routing", diySummary: "The manufacturer's F21/F02 guidance includes checking the drain path; use the exact installation instructions for routing limits.", diySteps: ["Restore gentle hose bends and remove pressure from behind the appliance.", "Run a short drain test while watching for leaks. If F21 returns, stop and request service."], proTitle: "Pump, drain path or sensing fault may remain", proSummary: "The external drain path appears clear or the error persists after correcting a visible kink.", hazard: "Opening the pump filter can release water; internal pump and electrical work should follow the exact model service procedure.", technicianNotes: ["Provide the model number and whether the drum retains water.", "Report the external hose check and when F21 appears in the cycle."], modelNote: "Whirlpool Product Help covers front-load F21/F02 troubleshooting; check your model manual before following a procedure."
  },
  {
    id: "maytag-washer-f5-e2-door-lock", slug: "f5-e2-door-lock", brand: "maytag", applianceType: "washer", errorCode: "F5 E2",
    title: "Maytag Washer F5 E2 — Door Lock", summary: "A door-area and load-obstruction check for Maytag F5 E2. Do not force the door or defeat the lock.",
    difficulty: "easy", estimatedTimeMinutes: 5,
    sourceTitle: "F5 E2 - Error Code", publisher: "Maytag Product Help", url: maytagSource, documentRef: "Maytag product-help guidance for F5 E2 door-lock code and consumer checks.",
    firstQuestion: "Is clothing or an item visibly caught between the door and the seal, or is the door visibly misaligned?", howToCheck: ["Wait until the washer stops and the door unlocks normally; do not pull against a locked door.", "Look around the visible door opening for laundry obstructing closure or debris at the seal.", "Close the door normally and confirm it sits flush without slamming."], yesLabel: "A visible obstruction or poor closure is present", noLabel: "The door closes normally and is unobstructed", diyTitle: "Remove the visible door obstruction", diySummary: "A door that cannot close normally can prevent the latch from engaging.", diySteps: ["Remove the caught laundry or visible obstruction without pulling the door against the lock.", "Close the door normally and retry once. If F5 E2 returns, stop and arrange service."], proTitle: "Door-lock system needs service", proSummary: "The door closes normally but the F5 E2 code remains.", hazard: "Latch, wiring and control diagnosis involves internal electrical components and must not bypass a door interlock.", technicianNotes: ["Give the technician the model number and exact code.", "Describe whether the door closes flush, locks, or makes any unusual sound."], modelNote: "Maytag Product Help code guidance; confirm the code in your exact model and region manual."
  },
  {
    id: "haier-washer-e2-door-lock", slug: "e2-door-lock", brand: "haier", applianceType: "washer", errorCode: "E2",
    title: "Haier Washer E2 — Door Lock", summary: "Haier's cited regional support page maps E2 to a door-lock issue. Other brands and Haier model families may assign E2 differently; this tree does not interpret E2 as a drain error.",
    difficulty: "easy", estimatedTimeMinutes: 5,
    sourceTitle: "Error Code-control panel display E2, E4, E8, F3, F4, F7, FC0, FC1, FC2, UNB, FA etc.", publisher: "Haier AE Support", url: haierSource, documentRef: "Haier AE support code article; E2 is described as a door-lock issue in its model-specific code list.",
    firstQuestion: "Is laundry caught at the door, or is the door visibly unable to close flush?", howToCheck: ["Wait for the washer to stop and unlock normally.", "Check only the visible door opening and seal for caught laundry or an obstruction.", "Do not pull on a locked door or attempt a manual interlock release."], yesLabel: "A visible obstruction prevents normal closure", noLabel: "The door is unobstructed and closes flush", diyTitle: "Clear the visible door obstruction", diySummary: "A caught item may prevent the door from closing and locking normally.", diySteps: ["Remove the visible item without forcing the door.", "Close the door normally and retry once; stop if the code returns."], proTitle: "Door lock requires qualified diagnosis", proSummary: "No obstruction is visible, or E2 remains after the door closes normally.", hazard: "Do not bypass the door lock. Internal latch and control repairs require service.", technicianNotes: ["Record the complete model number and region.", "Mention that this E2 mapping is from Haier AE guidance and whether the door closes and locks normally."], modelNote: "Haier AE support article only. E2 meanings vary by model; this guide does not treat E2 as a drain code."
  },
  {
    id: "midea-washer-e10-e30", slug: "e10-e30-water-door", brand: "midea", applianceType: "washer", errorCode: "E10 / E30",
    title: "Midea Washing Machine E10 / E30 — Inlet and Door Checks (MLH52S7AGS only)", summary: "For Midea model MLH52S7AGS only: the cited manual distinguishes E10 water-inlet timeout from E30 door-not-closed. Follow the displayed code's own branch; do not generalize to other Midea models.",
    difficulty: "moderate", estimatedTimeMinutes: 10,
    sourceTitle: "User Manual & Installation Instructions — MLH52S7AGS", publisher: "Midea", url: mideaWasherSource, documentRef: "MLH52S7AGS manual: E10 water-injection timeout, E30 door not closed properly; E21 is a separate drain timeout.",
    firstQuestion: "Is the full model number MLH52S7AGS?", howToCheck: ["Read the complete model number from the rating label; do not open a panel to find it.", "Read the exact displayed code only after confirming the model."], yesLabel: "Yes — this is model MLH52S7AGS", noLabel: "No — another model or the model is unclear", secondQuestion: "Does this model display exactly E10 or E30?", secondYesLabel: "Yes — E10 or E30 is displayed", secondNoLabel: "No — another code is displayed", secondCheck: ["For E10, check only the open supply taps and visible inlet hose condition; do not disconnect hoses.", "For E30, check whether the door closes normally and clothing is not caught in the opening.", "Do not force the door or remove panels."], diyTitle: "Use the matching model-manual check", diySummary: "The MLH52S7AGS manual assigns E10 and E30 to different conditions, so do not interchange their remedies.", diySteps: ["For E10, check that the supply taps are open and visible inlet hoses are not kinked; turn off water before any hose handling.", "For E30, check that the door is closed normally and clothing is not caught in the opening.", "Do not force the door or remove panels. If the matching check does not clear the code, arrange service."], proTitle: "Stop and confirm model-specific service guidance", proSummary: "The displayed code differs, the model is not MLH52S7AGS, or the code persists after safe checks.", hazard: "Water inlet work can cause flooding, and door-lock diagnosis must not bypass an interlock.", technicianNotes: ["Provide the full model number and exact code.", "For E10, report supply tap and visible hose condition. For E30, report whether the door closes normally."], modelNote: "For Midea MLH52S7AGS U.S. washer only. E10 and E30 are different; the manual lists E21 separately for drain timeout."
  },
  {
    id: "hisense-refrigerator-not-cooling", slug: "not-cooling-e1-unverified", brand: "hisense", applianceType: "refrigerator", errorCode: "E1 not verified for this symptom",
    title: "Hisense Refrigerator — Not Cooling (Checks & E1 Guidance)", summary: "The HRF254N6T*E manual does not document E1 as a not-cooling code. This guide covers general cooling checks only and does not interpret E1.",
    difficulty: "easy", estimatedTimeMinutes: 15,
    sourceTitle: "Refrigerator Use & Care Guide — HRF254N6T*E", publisher: "Hisense USA", url: hisenseManual, documentRef: "HRF254N6T*E manual: generic insufficient-cooling troubleshooting; E1 is not documented or linked to not cooling.",
    firstQuestion: "Can you identify a visible, external setup issue to correct, such as Demo Mode, blocked visible vents, or a door that does not close?", howToCheck: ["Check the display and interior light for signs that the appliance has power.", "Confirm Demo Mode is not indicated; the manual says Demo Mode prevents cooling and displays double 0F.", "Check that visible air outlets are not blocked and the doors close fully; do not move or open the appliance cabinet."], yesLabel: "Yes — a visible setting, vent or door issue is present", noLabel: "No — no visible setup issue is present", diyTitle: "Correct only the visible setup issue", diySummary: "The manual lists power, settings, airflow, door closure and clearance as general cooling checks; these are not an E1 diagnosis.", diySteps: ["Restore a setting to normal cooling if Demo Mode or an incorrect setting is visibly selected.", "Move items away from visible vents and ensure the doors close fully.", "Protect food if temperatures remain unsafe; do not refreeze thawed frozen food."], proTitle: "Cooling issue needs qualified service", proSummary: "The refrigerator still does not cool or an E1 code is displayed.", hazard: "The manual prohibits self-repair and warns against damaging the refrigerant circuit. E1 is not documented for this model family.", technicianNotes: ["Report the HRF254N6T*E model identifier and exact display text.", "Mention temperature behavior, Demo Mode display, power status and visible airflow/door checks."], modelNote: "Exact manual family HRF254N6T*E. E1-to-not-cooling mapping is unverified and intentionally not asserted."
  },
  {
    id: "lg-refrigerator-er-if-ice-maker-fan", slug: "er-if-ice-maker-fan", brand: "lg", applianceType: "refrigerator", errorCode: "Er IF / IF",
    title: "LG Refrigerator Er IF — Ice Maker Fan", summary: "LG Canada identifies IF/Er IF as an abnormal icemaker-fan condition. The user-level path is limited to power-off defrosting and checking for objects at visible vents; do not disassemble the fan.",
    difficulty: "easy", estimatedTimeMinutes: 240,
    sourceTitle: "IF Error Code", publisher: "LG Canada Support", url: lgFridge, documentRef: "Support article: abnormal icemaker fan, frost as a cause, four-hour power-off defrost and visible vent obstruction check.",
    firstQuestion: "With the refrigerator safely powered off, can you see an object blocking a visible air vent?", howToCheck: ["Consider food temperature before switching the refrigerator off for the manual's four-hour defrost period.", "Isolate power using the plug or breaker as the support article directs.", "While power is off, inspect only visible vents for objects; do not remove covers or reach into the fan."], yesLabel: "A visible object is blocking a vent", noLabel: "No visible vent obstruction", diyTitle: "Remove the visible vent obstruction and allow defrost", diySummary: "LG says frost can stop the icemaker fan and directs a four-hour power-off defrost with a visible vent check.", diySteps: ["Remove only an object that is plainly visible at the vent opening; do not insert tools or fingers behind a cover.", "Keep power off for the four-hour defrost interval, considering food safety.", "Restore power and monitor the code. Request service if it returns."], proTitle: "Icemaker fan service is needed", proSummary: "The IF code remains or there is no visible obstruction after the official power-off defrost check.", hazard: "The fan is internal. Disassembly or electrical repair is not included in LG's user-level guidance.", technicianNotes: ["Record model and whether the code is IF or Er IF.", "Report the four-hour power-off defrost and visible vent check."], modelNote: "LG Canada support article; verify the exact model manual for regional code labels and instructions."
  },
  {
    id: "samsung-dryer-he-high-temperature", slug: "he-high-temperature-check", brand: "samsung", applianceType: "dryer", errorCode: "HC / HE (regional/model-dependent)",
    title: "Samsung Dryer HC / HE — High-Temperature Check", summary: "Samsung UK groups HC/HE under compressor overheating or a high-temperature heating check. Other Samsung regions/models use different casing and meanings; confirm the exact manual before applying this tree.",
    difficulty: "moderate", estimatedTimeMinutes: 20,
    sourceTitle: "Samsung Tumble Dryer error codes - what do they mean?", publisher: "Samsung UK", url: samsungDryer, documentRef: "UK code table: HC/HE high-temperature heating/compressor check; user checks include breaker and lint filter, wiring only by licensed professional.",
    firstQuestion: "Is the dryer visibly overheating, or is the lint filter blocked?", howToCheck: ["If the dryer feels unusually hot or there is a burning smell, stop the cycle and do not continue using it.", "When cool and powered off, remove and clean the user-accessible lint filter according to the manual.", "Check the household breaker only if it is safe and accessible; do not inspect wiring."], yesLabel: "Overheating or a blocked lint filter is present", noLabel: "Neither is observed", diyTitle: "Stop use, clean the lint filter, and reassess", diySummary: "Samsung UK recommends lint-filter cleaning and a safe breaker check; it reserves heater wiring for a licensed professional.", diySteps: ["Do not run the dryer while it appears to overheat.", "Clean the lint filter after the appliance cools, following its manual.", "If the warning returns, stop and arrange service; do not open panels."], proTitle: "Heating-system diagnosis required", proSummary: "The code persists, or the dryer overheats despite a clean lint filter.", hazard: "Heater wiring and thermal protection are hazardous internal circuits. Samsung says wiring inspection requires a licensed professional.", technicianNotes: ["Record the complete model and exact code casing.", "Report whether the dryer was hot, the lint-filter condition and any breaker trip."], modelNote: "Samsung UK code table only. Codes vary by model, and U.S. hE/he behavior differs. Check your regional model manual."
  },
  {
    id: "bosch-dishwasher-e15-basepan-water", slug: "e15-basepan-water", brand: "bosch", applianceType: "dishwasher", errorCode: "E15",
    title: "Bosch Dishwasher E15 — Leak Protection", summary: "Bosch says E15 means the safety switch detected water in the dishwasher base. The manufacturer directs consumers to turn off water inflow and contact support; this tree does not advise tipping or opening the unit.",
    difficulty: "easy", estimatedTimeMinutes: 10,
    sourceTitle: "Dishwasher Troubleshooting: E15 Bosch Dishwasher Error Code", publisher: "Bosch", url: boschDishwasher, documentRef: "Bosch E15 support: water detected in base and leakage protection activated; turn off water inflow and contact support.",
    firstQuestion: "Can you safely reach and turn off the dishwasher's water inflow without moving or opening it?", howToCheck: ["Do not start another cycle or pull out a built-in dishwasher.", "If the water shutoff is safely accessible, turn it off; do not touch wet electrical areas.", "Contact Bosch support or a qualified service provider as directed."], yesLabel: "Yes — water inflow is off", noLabel: "No — the shutoff is not safely accessible", firstYesEnds: true, diyTitle: "Keep the water off and contact Bosch support", diySummary: "This is not a consumer repair path: Bosch's stated action is to shut off water inflow and contact support.", diySteps: ["Leave the dishwasher off and keep water inflow shut off.", "Do not tip, pull out, open the base or bypass the leak-protection system.", "Arrange Bosch support or qualified service."], proTitle: "Leak-protection service required", proSummary: "E15 means Bosch's safety switch detected water in the base and activated leak protection.", hazard: "Water and mains power may coexist inside the base; consumer access, tipping or bypassing the protection system is unsafe and not manufacturer-authorized.", technicianNotes: ["Report E15 and that the dishwasher's water inflow has been turned off, if accessible.", "Describe any visible external leak without moving the appliance."], modelNote: "Bosch U.S. E15 support guidance. The article does not authorize drying, tipping or opening the dishwasher base."
  },
  {
    id: "ge-dishwasher-not-starting-dead-control", slug: "not-starting-no-power", brand: "ge", applianceType: "dishwasher",
    title: "GE Dishwasher — Not Starting / No Power", summary: "GE's symptom guide lists door closure, household supply, control lock and model-specific leak protection as possible checks. No fault code is assigned to this symptom.",
    difficulty: "easy", estimatedTimeMinutes: 10, safeFirstCheck: true,
    sourceTitle: "Dishwasher - Will Not Run or Has No Power", publisher: "GE Appliances", url: geDishwasher, documentRef: "GE symptom troubleshooting: door closure, household fuse/breaker, accessible supply resets, control lock and some LCD leak protection.",
    firstQuestion: "Can you spot an external issue, such as a door that will not latch, Control Lock being on, or a safely accessible breaker/GFCI visibly tripped?", howToCheck: ["Check that a rack or utensil is not stopping the door from closing normally.", "Look for a Control Lock indicator and use the model manual's normal control sequence if it is on.", "Only if safe and dry, check whether an accessible breaker or GFCI is visibly tripped. Do not remove covers, handle wiring, or touch a wet, hot, or damaged plug."], yesLabel: "A door, lock, or safely accessible external supply issue is visible", noLabel: "No external issue is visible", diyTitle: "Correct a visible door, lock, or external supply issue", diySummary: "GE recommends checking door closure, Control Lock, and household supply reset points.", diySteps: ["Remove only a visible rack or utensil obstruction and close the door normally.", "If Control Lock is enabled, follow the model manual's normal unlock steps.", "If a safely accessible breaker or GFCI was visibly tripped, reset it once only if dry and safe. Do not touch a wet, hot, or damaged plug or any wiring.", "If the dishwasher remains unresponsive, stop and request service."], proTitle: "Household supply or appliance service check", proSummary: "The door, Control Lock, and safe external supply checks did not restore operation.", hazard: "Internal electrical diagnosis, live wiring, and outlet probing are not consumer checks. Stop if a plug or outlet is wet, hot, or damaged.", technicianNotes: ["Provide the exact model and display state.", "Report whether the door latches, Control Lock is on, and whether a safely accessible breaker/GFCI was checked."], firstYesEnds: true, modelNote: "GE symptom-support page; this is not a diagnostic code. Checks and leak-protection behavior vary by model."
  },
  {
    id: "gree-midea-mini-split-e1-e6", slug: "e1-e6-model-scoped-ac", brand: "gree", applianceType: "air_conditioner", errorCode: "E1 / E6 (model-specific)",
    title: "GREE / Midea Mini-Split E1 / E6 — Model-Specific Safety Guide", summary: "Do not assume one universal E1/E6 meaning. GREE Livo Plus 30K/36K B-revision maps E1 to high-pressure protection; GREE residential guidance maps E6 to communication failure; a Midea VRF cassette manual maps E1 to communication error and E6 to fan error. Internal diagnostics are pro-only.",
    difficulty: "advanced", estimatedTimeMinutes: 20,
    sourceTitle: "GREE Livo Plus Service Manual; GREE E6 guide; Midea VRF cassette manual", publisher: "GREE Comfort and Midea Building Technologies", url: greeManual, documentRef: "Separate model-specific code meanings: GREE Livo Plus 30K/36K B revision E1 high-pressure; GREE residential E6 communication; Midea one-way cassette VRF E1 communication and E6 fan error.",
    firstQuestion: "Which exact model family and code appear on the nameplate/display?", howToCheck: ["Read the brand, full model number and complete code without opening any panel.", "Match the unit to one of these exact model families and codes only: GREE Livo Plus 30K/36K 230V B-revision E1; GREE residential mini-split E6; Midea one-way cassette VRF E1/E6.", "If your unit does not match one of these exact model families, stop and contact its manufacturer or installer."], yesLabel: "The exact unit is one of the cited families", noLabel: "The model family is different or uncertain", diyTitle: "Only clear a visible airflow obstruction", diySummary: "A consumer visual check does not diagnose refrigerant, communication wiring or fan internals.", diySteps: ["For the cited GREE high-pressure family only, look for an obvious external airflow obstruction and check the user-accessible filter with power isolated as the owner's manual directs.", "Do not remove panels, touch wiring or the fan, use pressure gauges, operate service valves, or add/recover refrigerant.", "If the fault remains, stop and contact a qualified HVAC technician or the unit's supplier."], proTitle: "Hard stop — qualified HVAC service required", proSummary: "The code meaning is model-specific, and source-cited internal diagnostics are technician tasks.", hazard: "High-pressure protection and communication/fan codes can involve refrigerant circuits, mains voltage, internal wiring, fan motors or PCBs. No consumer panel removal, voltage tests, wiring work or refrigerant handling is permitted.", technicianNotes: ["Give the technician the full model and code, not just E1/E6.", "For GREE Livo Plus 30K/36K B-revision E1, report visible airflow and filter observations only.", "For GREE E6 or Midea VRF E1/E6, ask the supplier/service engineer to follow the exact family manual; do not infer a board failure from the code alone."], modelNote: "These code meanings differ by model family and are not interchangeable. GREE E1 high pressure is only the cited Livo Plus 30K/36K 230V B revision. Midea VRF E6 is a fan error, not a generic communication error.",
    secondQuestion: "For an exact GREE Livo Plus 30K/36K B-revision E1 only, is a visible intake/outlet obstruction or dirty user-accessible filter present?", secondCheck: ["Proceed only if the full model and revision exactly match the GREE manual.", "With the unit switched off as the owner manual directs, check only accessible filter and visible airflow obstructions.", "Do not inspect pressure, refrigerant or internal wiring."], sourceScope: "For the listed GREE Livo Plus E1 model only, do the visible check. Other listed AC codes need qualified service."
  }
];

function reference(spec: TreeSpec, index = 0): SourceReference {
  const urls = spec.id === "gree-midea-mini-split-e1-e6" ? [greeManual, greeE6, mideaVrf] : [spec.url];
  const titles = spec.id === "gree-midea-mini-split-e1-e6"
    ? ["Livo Plus Service Manual, 30K/36K 230V B revision", "GREE Mini Split E6 Error Code Troubleshooting Guide", "One-way Cassette VRF Indoor Unit Installation and Operation Manual"]
    : [spec.sourceTitle];
  const publishers = spec.id === "gree-midea-mini-split-e1-e6" ? ["GREE Comfort", "GREE Comfort", "Midea Building Technologies"] : [spec.publisher];
  const url = urls[index] ?? spec.url;
  return {
    id: `source-${index + 1}`,
    title: titles[index] ?? spec.sourceTitle,
    publisher: publishers[index] ?? spec.publisher,
    documentRef: spec.documentRef,
    url,
    scope: "error_code",
    verificationStatus: "verified",
  };
}

const usd = { DIY: { USD: { min: 0, max: 0 }, GBP: { min: 0, max: 0 } }, PRO: { USD: { min: 120, max: 350 }, GBP: { min: 95, max: 280 } } };

function makeTree(spec: TreeSpec): DiagnosticTree {
  const sourceCount = spec.id === "gree-midea-mini-split-e1-e6" ? 3 : 1;
  const sources: SourceReference[] = Array.from({ length: sourceCount }, (_, i) => reference(spec, i));
  const refs = sources.map((source) => source.id);
  const q2 = "q-second-check";
  const diySteps = spec.diySteps;
  const proNode = {
    id: "r-pro-service", type: "resolution_pro" as const, title: spec.proTitle,
    certaintyLevel: "possible_cause" as const, hazardReason: spec.hazard, summary: spec.proSummary,
    whatToTellTechnician: spec.technicianNotes, estimatedProCost: usd.PRO, sourceRefIds: refs,
  };
  const diyNode = {
    id: "r-safe-check-resolved", type: "resolution_diy" as const, title: spec.diyTitle,
    certaintyLevel: "possible_cause" as const, summary: spec.diySummary, steps: diySteps,
    toolsRequired: [], estimatedMinutes: 10, estimatedDiyCost: usd.DIY, estimatedProCost: usd.PRO,
    sourceRefIds: refs,
    ...(spec.safeFirstCheck ? { requiresSafetyGate: false } : {}),
  };
  const nodes: DiagnosticTree["nodes"] = {
    "sg-safety": {
      id: "sg-safety", type: "safety_gate", title: "Safety and model check", warningSummary: `${spec.modelNote} Do not open panels, touch wiring or force a locked component. Stop if water, heat, gas, refrigerant or electrical hazards are present.`,
      checklistItems: [
        { id: "exact-model", label: "I have the exact model number and checked the model limits listed here", required: true },
        { id: "no-disassembly", label: "I will not open covers, handle wiring, bypass a safety interlock or perform prohibited work", required: true },
      ], nextNodeId: "q-first-check",
    },
    "q-first-check": {
      id: "q-first-check", type: "question", title: "Start with the safe external check", prompt: spec.firstQuestion,
      estimatedMinutes: 5, toolsRequired: [], howToCheck: spec.howToCheck, options: [
        { label: spec.yesLabel, nextNodeId: spec.firstYesEnds ? "r-safe-check-resolved" : q2 },
        { label: spec.noLabel, nextNodeId: "r-pro-service" },
      ], sourceRefIds: refs,
      ...(spec.safeFirstCheck ? { requiresSafetyGate: false } : {}),
    },
    "q-second-check": {
      id: "q-second-check", type: "question", title: spec.secondQuestion ? "Confirm the exact model-specific user check" : "Did the safe check clear the issue?",
      prompt: spec.secondQuestion ?? "After the normal external check, has the fault cleared without opening or moving the appliance?",
      estimatedMinutes: 5, toolsRequired: [], howToCheck: spec.secondCheck ?? ["Recheck only the display and normal operation from outside the appliance.", "Do not repeat a test if it causes leaking, overheating, unusual noise or any unsafe condition."],
      options: [
        { label: spec.secondYesLabel ?? (spec.secondQuestion ? "Yes — the exact supported scope matches" : "Yes — the fault is gone after the safe check"), nextNodeId: spec.secondQuestion ? "q-safe-result" : "r-safe-check-resolved" },
        { label: spec.secondNoLabel ?? (spec.secondQuestion ? "No — the code or unit is outside scope" : "No — the code or symptom remains"), nextNodeId: "r-pro-service" },
      ], sourceRefIds: refs,
    },
    "r-safe-check-resolved": diyNode,
    "r-pro-service": proNode,
  };
  if (spec.secondQuestion) {
    nodes["q-safe-result"] = {
      id: "q-safe-result", type: "question", title: "Did the visible check restore normal operation?",
      prompt: "After correcting only the visible, manual-approved issue, does the symptom or code clear during normal operation?",
      estimatedMinutes: 5, toolsRequired: [], howToCheck: ["Observe the next normal operating cycle from outside the appliance.", "Stop immediately if the code returns or any unsafe condition appears."],
      options: [
        { label: "Yes, normal operation returned", nextNodeId: "r-safe-check-resolved" },
        { label: "No, the issue remains or returns", nextNodeId: "r-pro-service" },
      ], sourceRefIds: refs,
    };
  }
  if (spec.firstYesEnds) delete nodes["q-second-check"];
  if (spec.safeFirstCheck) delete nodes["sg-safety"];
  return {
    id: spec.id, slug: spec.slug, brand: spec.brand, applianceType: spec.applianceType,
    ...(spec.errorCode ? { errorCode: spec.errorCode } : {}),
    symptomKeywords: [spec.errorCode ?? "", spec.brand, spec.title, "troubleshooting", "fault"].filter(Boolean).map((x) => x.toLowerCase()),
    title: spec.title, summary: spec.summary, compatibleModelPrefixes: [], difficulty: spec.difficulty,
    estimatedTimeMinutes: spec.estimatedTimeMinutes, safetyPrerequisites: [spec.modelNote, "Stop and contact qualified service if your exact model is not covered by these instructions.", spec.hazard],
    lastCheckedAt: "2026-12-05", verificationStatus: "needs_review", sources,
    startNodeId: spec.safeFirstCheck ? "q-first-check" : "sg-safety", nodes, faqs: [
      { question: `What does ${spec.errorCode ?? "this symptom"} mean?`, answer: spec.summary },
      { question: "Can I open the appliance or work on wiring?", answer: "No. These trees limit consumer steps to safe, external or manual-approved checks. Internal electrical, refrigerant, mains-voltage and safety-interlock work must be handled by qualified service." },
    ],
  };
}

export const expandedDiagnosticTrees: readonly DiagnosticTree[] = specs.map(makeTree);
