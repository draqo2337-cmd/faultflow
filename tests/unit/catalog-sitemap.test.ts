import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { brands } from "@/data/catalog";
import { errorCodes, getEntryPath } from "@/data/error-codes";
import { diagnosticTrees } from "@/data/trees";

describe("catalog sitemap", () => {
  it("lists each new brand hub and canonical code page exactly once", () => {
    const pages = sitemap();
    const paths = pages.map((page) => new URL(page.url).pathname);

    expect(new Set(paths).size).toBe(paths.length);
    for (const slug of ["aeg", "zanussi", "hotpoint", "hoover", "smeg", "grundig"]) {
      expect(paths.filter((path) => path === `/diagnose/${slug}`)).toHaveLength(1);
    }
    expect(paths.filter((path) => path === "/diagnose/aeg")).toHaveLength(1);
    expect(paths.filter((path) => path === "/error-codes/aeg/e10")).toHaveLength(1);
    expect(paths).toEqual(expect.arrayContaining([
      "/tools/model-finder",
      "/tools/energy-waste",
      "/emergency",
      "/tools/triage-helper",
      "/about",
      "/contact",
      "/privacy-policy",
      "/terms",
    ]));
    expect(brands).toHaveLength(30);
    expect(errorCodes.every((entry) => paths.includes(getEntryPath(entry)))).toBe(true);
    expect(diagnosticTrees.every((tree) =>
      paths.includes(`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`),
    )).toBe(true);
  });
});
