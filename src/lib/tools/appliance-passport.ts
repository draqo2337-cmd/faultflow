import { applianceCategories, brands } from "@/data/catalog";
import type { CatalogAppliance } from "@/types/catalog";

export const PASSPORT_STORAGE_KEY = "faultflow:appliance-passport:v1";
export const PASSPORT_EXPORT_FORMAT = "faultflow-appliance-passport";
export const PASSPORT_EXPORT_VERSION = 1;
export const MAX_PASSPORT_APPLIANCES = 500;

export interface MaintenanceTask {
  id: string;
  title: string;
  cadence: string;
  instructions: string;
}

export interface PassportAppliance {
  id: string;
  nickname: string;
  brand: string;
  applianceType: CatalogAppliance;
  modelNumber: string;
  purchaseDate: string;
  completedTasks: Record<string, string>;
}

export interface PassportExport {
  format: typeof PASSPORT_EXPORT_FORMAT;
  version: typeof PASSPORT_EXPORT_VERSION;
  exportedAt: string;
  appliances: PassportAppliance[];
}

export type PassportParseResult =
  | { ok: true; appliances: PassportAppliance[] }
  | { ok: false; error: string };

const maintenanceByAppliance: Record<CatalogAppliance, readonly MaintenanceTask[]> = {
  "washing-machine": [
    {
      id: "washer-filter",
      title: "Clean the drain-pump filter, if user-accessible",
      cadence: "About every 3 months",
      instructions: "Follow the model manual, unplug first, and prepare for residual water. Do not remove panels or force a stuck filter.",
    },
    {
      id: "washer-dispenser-seal",
      title: "Rinse the dispenser and wipe the door seal",
      cadence: "About once a month",
      instructions: "Use the cleaning method recommended in your manual and leave the door ajar only if the manufacturer recommends it.",
    },
  ],
  dishwasher: [
    {
      id: "dishwasher-filter",
      title: "Check and rinse the removable filter",
      cadence: "About once a month",
      instructions: "Use the manual's removal and cleaning steps; stop if the filter is not designed to be removed by the owner.",
    },
    {
      id: "dishwasher-seal",
      title: "Wipe the door seal and edges",
      cadence: "About once a month",
      instructions: "Wipe accessible surfaces with a soft cloth and the cleaner permitted by the manual.",
    },
  ],
  refrigerator: [
    {
      id: "refrigerator-coils",
      title: "Remove dust from accessible condenser coils",
      cadence: "About every 6 months",
      instructions: "Only clean coils the manual identifies as owner-accessible; disconnect power first and do not move a built-in unit or touch wiring.",
    },
    {
      id: "refrigerator-gasket",
      title: "Check and gently clean the door gasket",
      cadence: "About every 3 months",
      instructions: "Wipe the accessible seal as directed by the manual and check for visible gaps or damage.",
    },
  ],
  dryer: [
    {
      id: "dryer-lint-path",
      title: "Clean the lint screen housing and nearby accessible area",
      cadence: "About every 3 months (also clear the screen after each load)",
      instructions: "Unplug before cleaning beyond the removable screen. Have an inaccessible or long exhaust duct inspected by a qualified professional.",
    },
    {
      id: "dryer-vent",
      title: "Check the exterior exhaust outlet for restricted airflow",
      cadence: "About every 6 months",
      instructions: "Follow the manual, keep clear of moving parts, and arrange qualified service if the duct is difficult to reach or shows heavy lint buildup.",
    },
  ],
  "oven-range": [
    {
      id: "oven-interior",
      title: "Clean cooled spills using the approved method",
      cadence: "As needed, after the oven has cooled",
      instructions: "Use only the manual-approved cleaning method; do not use self-clean features if the manual's safety conditions are not met.",
    },
    {
      id: "oven-gasket",
      title: "Visually check the door gasket and hinge area",
      cadence: "About every 6 months",
      instructions: "Inspect only; do not adjust or remove the gasket. Ask a qualified technician about damage or a door that will not close properly.",
    },
  ],
  microwave: [
    {
      id: "microwave-cavity",
      title: "Wipe the interior and turntable",
      cadence: "About once a month, or after spills",
      instructions: "Use the cleaning method in the manual and avoid abrasive products or liquid entering vents.",
    },
    {
      id: "microwave-door",
      title: "Check that the door closes cleanly and seals look intact",
      cadence: "About every 3 months",
      instructions: "Inspect only. Stop using the microwave and contact the manufacturer if the door, latch, or seal is damaged.",
    },
  ],
  "air-conditioner": [
    {
      id: "ac-filter",
      title: "Check and clean or replace the user-accessible air filter",
      cadence: "About monthly during regular use",
      instructions: "Follow the unit's manual for filter type, cleaning, and drying. Do not open electrical or refrigerant compartments.",
    },
    {
      id: "ac-clearance",
      title: "Keep the outdoor unit's accessible air path clear",
      cadence: "About every 3 months during the cooling season",
      instructions: "Remove only loose debris around the exterior. Do not remove guards, spray electrical parts, or work on refrigerant lines.",
    },
  ],
  "small-appliances": [
    {
      id: "small-appliance-cord",
      title: "Inspect the cord, plug, and casing for visible damage",
      cadence: "About every 3 months",
      instructions: "Unplug before inspection. Stop using an appliance with a damaged cord, plug, casing, or signs of overheating.",
    },
    {
      id: "small-appliance-clean",
      title: "Clean or descale using the model's instructions",
      cadence: "As recommended for the specific appliance and water conditions",
      instructions: "Small appliances vary widely; follow the exact manual and never immerse an appliance unless its manual explicitly permits it.",
    },
  ],
};

export function getMaintenanceTasks(applianceType: CatalogAppliance): readonly MaintenanceTask[] {
  return maintenanceByAppliance[applianceType];
}

/** Build a local, prefilled model-finder URL without including the private nickname. */
export function buildApplianceModelFinderHref(
  appliance: Pick<PassportAppliance, "brand" | "applianceType" | "modelNumber">,
): string {
  const params = new URLSearchParams({ brand: appliance.brand, appliance: appliance.applianceType });
  const model = appliance.modelNumber.trim();
  if (model) params.set("model", model);
  return `/tools/model-finder?${params.toString()}`;
}

export function createApplianceId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `appliance-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isValidPurchaseDate(value: string): boolean {
  if (value === "") return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function createPassportExport(
  appliances: PassportAppliance[],
  exportedAt = new Date().toISOString(),
): PassportExport {
  return {
    format: PASSPORT_EXPORT_FORMAT,
    version: PASSPORT_EXPORT_VERSION,
    exportedAt,
    appliances,
  };
}

export function serializePassport(appliances: PassportAppliance[], exportedAt?: string): string {
  return JSON.stringify(createPassportExport(appliances, exportedAt), null, 2);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isKnownAppliance(value: unknown): value is CatalogAppliance {
  return typeof value === "string" && applianceCategories.some((category) => category.slug === value);
}

function isKnownBrand(value: unknown): value is string {
  return typeof value === "string" && brands.some((brand) => brand.slug === value);
}

function validateAppliance(value: unknown): PassportAppliance | null {
  if (!isRecord(value)) return null;
  const { id, nickname, brand, applianceType, modelNumber, purchaseDate, completedTasks } = value;
  if (
    typeof id !== "string" || !id.trim() || id.length > 120 ||
    typeof nickname !== "string" || !nickname.trim() || nickname.length > 80 ||
    !isKnownBrand(brand) || !isKnownAppliance(applianceType) ||
    typeof modelNumber !== "string" || modelNumber.length > 120 ||
    typeof purchaseDate !== "string" || !isValidPurchaseDate(purchaseDate) ||
    !isRecord(completedTasks)
  ) return null;

  const allowedTaskIds = new Set(getMaintenanceTasks(applianceType).map((task) => task.id));
  const normalizedCompletions: Record<string, string> = {};
  for (const [taskId, completedAt] of Object.entries(completedTasks)) {
    if (!allowedTaskIds.has(taskId) || typeof completedAt !== "string") return null;
    const date = new Date(completedAt);
    if (!Number.isFinite(date.getTime())) return null;
    normalizedCompletions[taskId] = date.toISOString();
  }

  return {
    id: id.trim(),
    nickname: nickname.trim(),
    brand,
    applianceType,
    modelNumber: modelNumber.trim(),
    purchaseDate,
    completedTasks: normalizedCompletions,
  };
}

export function parsePassportJson(text: string): PassportParseResult {
  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    return { ok: false, error: "That file is not valid JSON." };
  }
  if (!isRecord(value) || value.format !== PASSPORT_EXPORT_FORMAT) {
    return { ok: false, error: "This file is not a FaultFlow appliance passport backup." };
  }
  if (value.version !== PASSPORT_EXPORT_VERSION) {
    return { ok: false, error: "This backup uses an unsupported passport format version." };
  }
  if (!Array.isArray(value.appliances) || value.appliances.length > MAX_PASSPORT_APPLIANCES) {
    return { ok: false, error: `The backup must contain no more than ${MAX_PASSPORT_APPLIANCES} appliances.` };
  }

  const appliances: PassportAppliance[] = [];
  const ids = new Set<string>();
  for (const rawAppliance of value.appliances) {
    const appliance = validateAppliance(rawAppliance);
    if (!appliance) {
      return { ok: false, error: "The backup contains an appliance with invalid or unsupported fields." };
    }
    if (ids.has(appliance.id)) {
      return { ok: false, error: "The backup contains duplicate appliance IDs." };
    }
    ids.add(appliance.id);
    appliances.push(appliance);
  }
  return { ok: true, appliances };
}

export function mergeImportedAppliances(
  current: PassportAppliance[],
  imported: PassportAppliance[],
): PassportAppliance[] {
  const merged = new Map(current.map((appliance) => [appliance.id, appliance]));
  for (const appliance of imported) merged.set(appliance.id, appliance);
  return Array.from(merged.values());
}
