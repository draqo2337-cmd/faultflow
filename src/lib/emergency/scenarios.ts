import type { Market } from "@/lib/market/market";

export const EMERGENCY_SCENARIOS = [
  {
    id: "water-leak",
    title: "Active water leak or flooding",
    short: "Water is leaking, pooling, or flooding.",
    intro: "Protect people first. Water near an appliance, cord, or outlet can create an electrical hazard.",
    steps: [
      "Keep away from standing water if it could be near electrical equipment. Do not touch the appliance, plug, cord, or outlet.",
      "If the appliance water shutoff is reachable from a dry, safe place, close it. Do not move a built-in appliance or step into water to reach a valve.",
      "If water is near electrical equipment, move away. Only switch off the circuit from a dry, safe location; if you cannot do that without approaching the water, leave it to emergency responders or a qualified professional.",
      "Once the area is safe, contain visible water with towels. Leave the appliance off and arrange qualified service; do not restart it to test for leaks.",
    ],
  },
  {
    id: "smoke-fire",
    title: "Burning smell or visible smoke",
    short: "There is a burning odor, smoke, or flame.",
    intro: "Treat smoke or flame as an immediate hazard. Do not open the appliance or try to diagnose it.",
    steps: [
      "Stop using the appliance. Do not open panels, pull a smoking appliance, or touch a hot plug or cord.",
      "Warn others and leave the area if smoke or flame is present. Do not use water on an appliance or electrical fire.",
      "From a safe location outside, call local emergency services if smoke, heat, or flame continues. Do not re-enter until responders say it is safe.",
      "Keep the appliance off and have it inspected by a qualified professional before it is used again.",
    ],
  },
  {
    id: "gas-smell",
    title: "Gas smell near an oven or dryer",
    short: "You smell gas or suspect a gas leak.",
    intro: "Do not troubleshoot a suspected gas leak. Leave first; make calls from a safe location outside.",
    steps: [
      "Do not light flames, smoke, or operate lights, plugs, appliances, or other electrical switches. Do not unplug anything.",
      "Leave the building immediately. If a door or window can be opened by hand on your way out without delaying you, do so; never stop to ventilate.",
      "Once safely outside and away from the smell, call the emergency gas service or local emergency services using the number shown for your selected market.",
      "Do not return or restart the appliance until the gas emergency service or responders say it is safe.",
    ],
  },
  {
    id: "electrical-risk",
    title: "Sparks, breaker trip, or shock risk",
    short: "You see sparks, a breaker trips, or someone feels a shock.",
    intro: "Keep people clear of the appliance and any water, plug, cord, or exposed wiring.",
    steps: [
      "Do not touch the appliance, plug, cord, outlet, exposed wiring, or nearby water. Do not reset the breaker or try the appliance again.",
      "Move people and pets away. If anyone has been shocked or is injured, call local emergency services from a safe place.",
      "Only switch off the circuit if the breaker is accessible from a dry, safe area without approaching sparks or water. If not, leave it alone and get help.",
      "Keep the appliance off and contact a qualified electrician or appliance technician. Do not open the appliance or attempt internal electrical work.",
    ],
  },
] as const;

export type EmergencyScenarioId = (typeof EMERGENCY_SCENARIOS)[number]["id"];

export interface EmergencyContact {
  number: string;
  telephone: string;
  label: string;
  detail: string;
}

export function getEmergencyContact(market: Market, scenario: EmergencyScenarioId): EmergencyContact {
  if (scenario === "gas-smell") {
    if (market === "UK") {
      return { number: "0800 111 999", telephone: "+44800111999", label: "National Gas Emergency Service", detail: "Call from outside, away from the smell." };
    }
    if (market === "EU") {
      return { number: "112", telephone: "112", label: "EU emergency number", detail: "Ask for the appropriate gas emergency service." };
    }
    return { number: "911", telephone: "911", label: "Emergency services", detail: "Call from outside and also contact your gas utility's emergency line." };
  }

  if (market === "UK") {
    return { number: "999 or 112", telephone: "999", label: "Emergency services", detail: "Call if there is immediate danger, fire, injury, or a serious electrical hazard." };
  }
  if (market === "EU") {
    return { number: "112", telephone: "112", label: "EU emergency number", detail: "Call if there is immediate danger, fire, injury, or a serious electrical hazard." };
  }
  return { number: "911", telephone: "911", label: "Emergency services", detail: "Call if there is immediate danger, fire, injury, or a serious electrical hazard." };
}
