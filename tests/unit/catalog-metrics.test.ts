import { describe, expect, it } from "vitest";
import { getSiteMetrics } from "@/lib/metrics";

describe("catalog site metrics", () => {
  it("uses the current catalog and preserves brand and category totals", () => {
    expect(getSiteMetrics()).toMatchObject({
      interactiveTrees: 30,
      errorCodeEntries: 453,
      brandsListed: 30,
      categoriesCovered: 8,
    });
  });
});
