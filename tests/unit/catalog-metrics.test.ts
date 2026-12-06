import { describe, expect, it } from "vitest";
import { applianceCategories, diagnosticAppliance } from "@/data/catalog";
import { errorCodes } from "@/data/error-codes";
import { diagnosticTrees } from "@/data/trees";
import { getSiteMetrics } from "@/lib/metrics";

describe("catalog site metrics", () => {
  it("uses the current catalog and preserves brand and category totals", () => {
    const coveredCategories = applianceCategories.filter((category) =>
      errorCodes.some((entry) => entry.appliance === category.slug)
        || diagnosticTrees.some((tree) => tree.applianceType === diagnosticAppliance(category.slug)),
    ).length;
    expect(getSiteMetrics()).toMatchObject({
      interactiveTrees: 30,
      errorCodeEntries: 400,
      brandsListed: 30,
      categoriesCovered: coveredCategories,
      featuredExperiencePages: 3,
    });
    expect(coveredCategories).toBe(8);
  });
});
