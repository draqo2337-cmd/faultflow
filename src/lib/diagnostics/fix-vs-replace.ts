/**
 * Fix-vs-Replace planning model.
 *
 * This is a transparent, deterministic comparison — not financial advice and
 * not a prediction. It compares the money you would likely spend over the next
 * few years keeping the current machine repaired against replacing it now.
 *
 * - Repair route: the quoted repair + a wear-based maintenance budget for the
 *   remaining service life + the energy you keep paying versus a new machine.
 * - Replace route: the new machine + delivery/installation, offset by the
 *   energy saving of the newer machine.
 *
 * All inputs are whole currency units in the user's chosen currency; outputs
 * are rounded to whole units so the UI never implies false precision.
 */

export type FixOrReplaceVerdict = "repair" | "replace" | "close_call";

export interface FixOrReplaceInput {
  /** Quoted cost of the current repair. */
  repairCost: number;
  /** Purchase price of an equivalent new appliance. */
  replacementCost: number;
  /** Delivery, installation, or disposal charges for the new appliance. */
  installationCost?: number;
  /** Age of the current appliance in years. */
  ageYears: number;
  /** Expected service life of the appliance in years. */
  expectedLifeYears: number;
  /** Estimated monthly energy saving of a newer, more efficient machine. */
  monthlyEnergySavings?: number;
}

export interface FixOrReplaceResult {
  /** Years of expected service life left in the current machine. */
  remainingLifeYears: number;
  /** Planning horizon in years (up to five, capped by remaining life). */
  horizonYears: number;
  /** Expected spend over the horizon if the machine is repaired. */
  repairTotal: number;
  /** Expected spend over the horizon if the machine is replaced. */
  replaceTotal: number;
  /** Positive when repairing is the cheaper route. */
  savingsFromRepair: number;
  /** Annual maintenance budget used for the aging machine. */
  annualMaintenanceBudget: number;
  /** Energy savings applied over the horizon. */
  energySavingsTotal: number;
  /** Quoted repair as a percentage of the replacement price. */
  repairCostSharePercent: number;
  verdict: FixOrReplaceVerdict;
  reasons: string[];
}

const HORIZON_YEARS = 5;

export const FIX_OR_REPLACE_DEFAULTS: FixOrReplaceInput = {
  repairCost: 150,
  replacementCost: 700,
  installationCost: 60,
  ageYears: 4,
  expectedLifeYears: 12,
  monthlyEnergySavings: 2,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitize(value: number | undefined, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : fallback;
}

export function calculateFixOrReplace(input: FixOrReplaceInput): FixOrReplaceResult {
  const repairCost = sanitize(input.repairCost);
  const replacementCost = sanitize(input.replacementCost);
  const installationCost = sanitize(input.installationCost);
  const ageYears = sanitize(input.ageYears);
  const expectedLifeYears = Math.max(1, sanitize(input.expectedLifeYears, 1));
  const monthlyEnergySavings = sanitize(input.monthlyEnergySavings);

  const remainingLifeYears = Math.max(0, expectedLifeYears - ageYears);
  const horizonYears = Math.min(HORIZON_YEARS, remainingLifeYears);
  const energySavingsTotal = monthlyEnergySavings * 12 * horizonYears;

  // Older machines fail more often: 4% of replacement value per year when
  // nearly new, rising to ~14% at the end of the expected service life.
  const wear = clamp(ageYears / expectedLifeYears, 0, 1);
  const annualMaintenanceBudget = replacementCost * (0.04 + 0.1 * wear);

  const repairTotal = repairCost + annualMaintenanceBudget * horizonYears + energySavingsTotal;
  const replaceTotal = replacementCost + installationCost;
  const savingsFromRepair = replaceTotal - repairTotal;
  const repairCostSharePercent =
    replacementCost > 0 ? Math.round((repairCost / replacementCost) * 100) : 0;

  const reasons: string[] = [];
  let verdict: FixOrReplaceVerdict = "close_call";

  if (remainingLifeYears <= 0) {
    verdict = "replace";
    reasons.push("The appliance is at or past its expected service life.");
  } else if (replacementCost > 0 && repairCost >= replacementCost) {
    verdict = "replace";
    reasons.push("The repair quote is at least as much as a new appliance.");
  } else if (remainingLifeYears < 2 && repairCostSharePercent > 40) {
    verdict = "replace";
    reasons.push("Less than two years of expected life remains and the repair is a large share of replacement.");
  } else if (replaceTotal > 0 && repairTotal <= replaceTotal * 0.8) {
    verdict = "repair";
    reasons.push("Repairing costs at least a fifth less than replacing over the planning period.");
  } else if (repairTotal >= replaceTotal) {
    verdict = "replace";
    reasons.push("The repair plus expected maintenance costs as much as replacing.");
  } else {
    reasons.push("The two routes land within about a fifth of each other — get a second quote before deciding.");
  }

  if (monthlyEnergySavings > 0 && horizonYears > 0) {
    reasons.push(
      `A newer machine is assumed to save about ${Math.round(monthlyEnergySavings)} per month in energy; that saving is credited to the replacement route.`,
    );
  }
  if (repairCostSharePercent >= 50 && verdict !== "repair") {
    reasons.push(`The repair is ${repairCostSharePercent}% of the replacement price, a common rule-of-thumb warning line.`);
  }

  return {
    remainingLifeYears: Math.round(remainingLifeYears * 10) / 10,
    horizonYears,
    repairTotal: Math.round(repairTotal),
    replaceTotal: Math.round(replaceTotal),
    savingsFromRepair: Math.round(savingsFromRepair),
    annualMaintenanceBudget: Math.round(annualMaintenanceBudget),
    energySavingsTotal: Math.round(energySavingsTotal),
    repairCostSharePercent,
    verdict,
    reasons,
  };
}
