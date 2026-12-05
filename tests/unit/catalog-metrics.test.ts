import { describe, expect, it } from "vitest";
import { getSiteMetrics } from "@/lib/metrics";

describe("catalog site metrics", () => {
  it("uses the actual Phase 1 catalog and preserves the existing tree and category totals", () => {
    expect(getSiteMetrics()).toMatchObject({
      interactiveTrees: 15,
      errorCodeEntries: 447,
      brandsListed: 30,
      categoriesCovered: 8,
    });
  });
});
