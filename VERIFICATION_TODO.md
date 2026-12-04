# FaultFlow Technical Verification TODO

**Review date:** 2026-12-03  
**Status:** MVP seed content is structurally validated, but is **not cleared for unqualified production publication**. Every item below needs human review against the exact model's primary documentation before its `needs_review` flag can be changed.

The three trees intentionally start with **zero community votes**. No repair-success percentage, report count, or testimonial is seeded by the application.

## Verification rules

- A `verified` source badge means the linked public document was read during this build and supports the stated procedure or definition. It does **not** verify every model or every cost range in the tree.
- A node is shown as pending technical review when any source it cites is `needs_review`.
- Do not replace `needs_review` with `verified` based on an AI summary, forum, search snippet, or generic repair experience. Use the exact manufacturer manual/service document for the model family.
- Cost ranges are planning estimates in USD/GBP, not quotes or verified market research.

## Bosch front-load washer — E18

Canonical URL: `/diagnose/bosch/washer/e18-not-draining`

### Directly checked official sources

- [Bosch E18 support article](https://www.bosch-home.com/us/owner-support/get-support/e18-in-display): E18 is associated with a pump blockage or a blocked/kinked hose; the article gives drain-hose and pump-cleaning guidance and warns that leaking water may be hot.
- [Bosch washer filter-cleaning article](https://www.bosch-home.com/us/owner-support/get-support/cleaning-the-washing-machine-filter): documents disconnecting power, opening the service flap, draining the tube, removing the pump cover/lint filter, checking for foreign objects, and checking that the impeller can turn freely.

### Human sign-off required

- [ ] Confirm the `WAT28`, `WAN28`, and `WGG` prefixes and their series names against Bosch E-Nr/model documentation. These are currently `needs_review` and are not a promise of compatibility.
- [ ] Confirm drain-hose routing, maximum drain height, standpipe, and siphon instructions for each intended chassis. Do not publish a universal height figure without the model documentation.
- [ ] Confirm the model-specific owner-manual reference currently represented by `bosch-owner-manual-error-codes`.
- [ ] Verify the audible pump/electrical diagnostic branch (`q-pump-retest`) and the wiring/control-module pro boundary against service documentation. The public E18 article does not establish an electrical diagnosis.
- [ ] Verify whether drain-pump replacement is consumer-accessible for each model, including access position, tools, seals, and whether any tipping is permitted. The generic tree deliberately does not instruct laying the washer on its side.
- [ ] Confirm all DIY/pro cost ranges with dated regional parts and labour research; retain the “Technical Estimates” label.

## LG front-load washer — UE/Ub

Canonical URL: `/diagnose/lg/washer/ue-unbalanced-load`

### Directly checked official sources

- [LG UE help article](https://www.lg.com/us/support/help-library/lg-front-load-washer-how-to-resolve-a-ue-error--20154453962404): documents uneven laundry, unsuitable load amounts, and an unlevelled washer; recommends redistribution, approximately two-thirds drum capacity, and levelling.
- [LG UE/Ub troubleshooting article](https://www.lg.com/us/support/help-library/front-load-washer-troubleshooting-a-ueub-error-code--20151504643089): documents unbalanced laundry, load amount, and levelling checks.
- [LG shipping materials and vibration article](https://www.lg.com/nz/support/product-support/troubleshooting/help-library/cs-CT20186046-20151257848320): documents rear shipping-bolt removal, hole caps, retaining bolts for transport, and the vibration risk of operating with shipping materials fitted.
- [LG levelling article](https://www.lg.com/us/support/help-library/lg-washer-how-to-level-an-lg-front-load-washing-machine--1337722869465): documents lock-nut and levelling-foot adjustment and a final level check.

### Human sign-off required

- [ ] Confirm the `WM` and `WT` prefixes and whether the tree should cover top-load models. The reviewed articles used for this tree are front-load guidance; the `WT` entry is not verified.
- [ ] Confirm the exact service-manual procedures represented by `lg-mechanical-review` before presenting shock-absorber, tub-bearing, or spider-arm inspection/replacement as model-applicable.
- [ ] Review the visual suspension-check branch and remove or revise any observation that is not supported for the target chassis.
- [ ] Verify whether shock absorbers must be replaced as a matched set for each intended model; the tree currently presents replacement as a possible cause, not a confirmed universal repair.
- [ ] Confirm the professional hard-stop wording for tub/spider-arm work and the associated cost ranges.
- [ ] The reviewed LG articles do **not** establish a universal lowercase `uE` versus uppercase `UE` distinction. Do not restore that claim without a primary LG source that explicitly supports it for the intended models.
- [ ] Confirm all DIY/pro cost ranges and any anti-vibration-mat recommendation locally.

## Whirlpool dishwasher — standing water / Clean light

Canonical URL: `/diagnose/whirlpool/dishwasher/not-draining-clean-light-blinking`

### Directly checked official sources

- [Whirlpool Clean Light Flashing](https://producthelp.whirlpool.com/Dishwashers/Dishwasher/Error_Code_or_Flashing_Lights/Beeping%2F%2FFlashing/Clean_Light_Flashing_-_Dishwasher): describes a two-part Function/Error flash sequence, with a short pause between sets and a longer pause before repetition; example F7-E1.
- [Whirlpool Dishwasher Error Codes — Reading](https://producthelp.whirlpool.com/Dishwashers/Product_Info/Dishwasher_Product_Assistance/Dishwasher_Error_Codes_-_Reading): confirms how to read the two-part flash sequence. It does not provide a universal repair or reset procedure.
- [Whirlpool Dishwasher Not Draining](https://producthelp.whirlpool.com/Dishwashers/Product_Info/Dishwasher_Product_Assistance/Dishwasher_Not_Draining): lists clogged filter, sump debris, kinked/blocked hose, disposal/sink-connection problems, and jammed drain pump; gives filter, hose, high-loop, disposal, and air-gap checks.
- [Whirlpool Not Draining — Water Remains](https://producthelp.whirlpool.com/Dishwashers/Dishwasher/Cycle_Concerns/Not_Draining%2F%2FWater_Remains/Not_Draining_-_Water_Remain_at_End_of_Cycle_-_Dishwasher): explains the normal small amount of water around the filter and lists disposal, air-gap, debris, and detergent checks.

### Human sign-off required

- [ ] Confirm `WDF` and `WDT` model-prefix compatibility against Whirlpool model documentation.
- [ ] Confirm the exact installation-manual reference represented by `wp-install-drain-hose`, including model-specific high-loop/air-gap routing and hose replacement instructions.
- [ ] Verify the model-specific drain-pump access/replacement procedure before presenting the DIY pump branch as applicable. The public article supports the symptom distinction, not a universal replacement procedure.
- [ ] Confirm the control-board/electrical hard stop and the circumstances in which a drain actuator/solenoid is present.
- [ ] Obtain the exact model's F–E error-code table before interpreting any Clean-light pattern. The public pages only explain how to count the flashes; they do not establish that a blinking Clean light means a drain fault or a heating fault.
- [ ] Confirm all DIY/pro cost ranges with dated regional parts and labour research.

## Cross-tree launch checklist

- [ ] A qualified appliance technician has reviewed every physical instruction and safety-gate checklist for the intended model families.
- [ ] Every model-prefix mapping has a primary source and an explicit verification date.
- [ ] Every cost range has a dated regional estimate methodology and remains labelled as a technical estimate.
- [ ] Legal/privacy pages and the consent layer are reviewed before advertising is enabled.
- [ ] Community feedback is connected to the real API in Phase 4; statistics stay hidden below 15 reports and no synthetic votes are introduced.
- [ ] After sign-off, update `lastVerifiedAt` only for the claims actually rechecked, and rerun `npm run validate:trees`, `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
