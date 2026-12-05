import { describe, expect, it } from "vitest";
import { getSiteMetrics } from "@/lib/metrics";

describe("catalog site metrics", () => {
  it("uses the actual Phase 2 catalog and preserves brand and category totals", () => {
    expect(getSiteMetrics()).toMatchObject({
      interactiveTrees: 23,
      errorCodeEntries: 453,
      brandsListed: 30,
      categoriesCovered: 8,
    });
  });
});
