import type { MetadataRoute } from "next";
import { diagnosticTrees, listBrandApplianceCombos } from "@/data/trees";
import { absoluteUrl } from "@/lib/seo";

/** Release date for pages without their own review date. */
const SITE_UPDATED = new Date("2026-12-04T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: SITE_UPDATED, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/diagnose"), lastModified: SITE_UPDATED, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/fix-or-replace"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/how-it-works"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.6 },
  ];

  const hubs: MetadataRoute.Sitemap = listBrandApplianceCombos().map(({ brand, appliance }) => ({
    url: absoluteUrl(`/diagnose/${brand}/${appliance}`),
    lastModified: SITE_UPDATED,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const trees: MetadataRoute.Sitemap = diagnosticTrees.map((tree) => ({
    url: absoluteUrl(`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`),
    lastModified: new Date(`${tree.lastVerifiedAt}T00:00:00.000Z`),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...pages, ...hubs, ...trees];
}
