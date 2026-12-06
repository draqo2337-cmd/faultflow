import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { globalSearchIndex } from "@/data/search-index";
import { FEATURED_PUBLIC_ROUTES, getSiteMetrics } from "@/lib/metrics";

describe("featured route discoverability", () => {
  it("keeps the featured route metric, sitemap, and global search index aligned", () => {
    const sitemapPaths = sitemap().map((entry) => new URL(entry.url).pathname);
    const indexedToolPaths = globalSearchIndex
      .filter((entry) => entry.kind === "tool")
      .map((entry) => entry.href);

    expect(getSiteMetrics().featuredExperiencePages).toBe(FEATURED_PUBLIC_ROUTES.length);
    expect(FEATURED_PUBLIC_ROUTES.map((route) => route.href)).toEqual([
      "/tools",
      "/emergency",
      "/tools/triage-helper",
    ]);

    for (const route of FEATURED_PUBLIC_ROUTES) {
      expect(sitemapPaths.filter((path) => path === route.href), `${route.href} sitemap entry`).toHaveLength(1);
      expect(indexedToolPaths.filter((path) => path === route.href), `${route.href} search entry`).toHaveLength(1);
    }
  });

  it("preserves source-constrained language in featured search summaries", () => {
    const emergency = globalSearchIndex.find((entry) => entry.href === "/emergency");
    const helper = globalSearchIndex.find((entry) => entry.href === "/tools/triage-helper");

    expect(emergency?.summary).toMatch(/non-invasive/i);
    expect(helper?.summary).toMatch(/cited codes and interactive diagnostics/i);
    expect(helper?.summary).toMatch(/abstain/i);
  });
});
