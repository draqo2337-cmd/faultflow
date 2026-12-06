import { describe, expect, it } from "vitest";
import { applianceCategories } from "@/data/catalog";
import {
  createPassportExport,
  buildApplianceModelFinderHref,
  getMaintenanceTasks,
  isValidPurchaseDate,
  mergeImportedAppliances,
  parsePassportJson,
  serializePassport,
  type PassportAppliance,
} from "@/lib/tools/appliance-passport";

const appliance: PassportAppliance = {
  id: "washer-1",
  nickname: "Laundry washer",
  brand: "bosch",
  applianceType: "washing-machine",
  modelNumber: "WAT28400UC",
  purchaseDate: "2021-06-15",
  completedTasks: { "washer-filter": "2026-12-01T12:00:00.000Z" },
};

describe("appliance passport utilities", () => {
  it("builds a local model-finder link without exposing the private nickname", () => {
    const href = buildApplianceModelFinderHref(appliance);
    expect(href).toBe("/tools/model-finder?brand=bosch&appliance=washing-machine&model=WAT28400UC");
    expect(href).not.toContain(appliance.nickname);
    expect(href).not.toContain("http");
    expect(buildApplianceModelFinderHref({ ...appliance, modelNumber: "M&X/42" })).toContain("model=M%26X%2F42");
  });

  it("provides at least one owner-level maintenance reminder for every catalog category", () => {
    for (const category of applianceCategories) {
      expect(getMaintenanceTasks(category.slug).length).toBeGreaterThan(0);
      expect(getMaintenanceTasks(category.slug).every((task) => task.id && task.title && task.cadence && task.instructions)).toBe(true);
    }
    expect(getMaintenanceTasks("washing-machine")[0]?.cadence).toMatch(/3 months/i);
    expect(getMaintenanceTasks("refrigerator")[0]?.cadence).toMatch(/6 months/i);
  });

  it("round-trips appliance details and maintenance completion timestamps through JSON", () => {
    const json = serializePassport([appliance], "2026-12-05T10:00:00.000Z");
    const parsed = parsePassportJson(json);
    expect(parsed).toEqual({ ok: true, appliances: [appliance] });
    expect(JSON.parse(json)).toMatchObject({
      format: "faultflow-appliance-passport",
      version: 1,
      exportedAt: "2026-12-05T10:00:00.000Z",
    });
  });

  it("accepts a valid empty backup and rejects malformed JSON or the wrong format", () => {
    expect(parsePassportJson(JSON.stringify(createPassportExport([])))).toEqual({ ok: true, appliances: [] });
    expect(parsePassportJson("not json")).toEqual({ ok: false, error: "That file is not valid JSON." });
    expect(parsePassportJson(JSON.stringify({ appliances: [] }))).toMatchObject({ ok: false });
  });

  it("rejects unsupported versions, invalid catalog values, bad dates and duplicate IDs", () => {
    expect(parsePassportJson(JSON.stringify({ ...createPassportExport([appliance]), version: 2 }))).toMatchObject({ ok: false, error: expect.stringMatching(/unsupported/i) });
    expect(parsePassportJson(serializePassport([{ ...appliance, brand: "not-a-brand" }]))).toMatchObject({ ok: false, error: expect.stringMatching(/invalid/i) });
    expect(parsePassportJson(serializePassport([{ ...appliance, purchaseDate: "2021-02-30" }]))).toMatchObject({ ok: false, error: expect.stringMatching(/invalid/i) });
    expect(parsePassportJson(serializePassport([appliance, appliance]))).toEqual({ ok: false, error: "The backup contains duplicate appliance IDs." });
    expect(parsePassportJson(serializePassport([{ ...appliance, completedTasks: { "not-a-task": "2026-01-01T00:00:00.000Z" } }]))).toMatchObject({ ok: false, error: expect.stringMatching(/invalid/i) });
  });

  it("validates optional purchase dates without accepting impossible dates", () => {
    expect(isValidPurchaseDate("")).toBe(true);
    expect(isValidPurchaseDate("2024-02-29")).toBe(true);
    expect(isValidPurchaseDate("2023-02-29")).toBe(false);
    expect(isValidPurchaseDate("06/15/2021")).toBe(false);
  });

  it("merges imported records by ID without dropping unrelated local appliances", () => {
    const localSecond = { ...appliance, id: "fridge-2", nickname: "Garage fridge", applianceType: "refrigerator" as const };
    const importedUpdated = { ...appliance, nickname: "Laundry room washer", modelNumber: "Updated model" };
    const importedNew = { ...appliance, id: "dryer-3", nickname: "Guest dryer", applianceType: "dryer" as const };
    expect(mergeImportedAppliances([appliance, localSecond], [importedUpdated, importedNew])).toEqual([
      importedUpdated,
      localSecond,
      importedNew,
    ]);
  });
});
