import type { MetadataRoute } from "next";
import { diagnosticTrees, listBrandApplianceCombos } from "@/data/trees";
import { absoluteUrl } from "@/lib/seo";
import { brands } from "@/data/catalog";
import { errorCodes, getEntryPath } from "@/data/error-codes";
import { FEATURED_PUBLIC_ROUTES } from "@/lib/metrics";

/** Release date for pages without their own review date. */
const SITE_UPDATED = new Date("2026-12-05T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: SITE_UPDATED, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/diagnose"), lastModified: SITE_UPDATED, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/brands"), lastModified: SITE_UPDATED, changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/error-codes"), lastModified: SITE_UPDATED, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/fix-or-replace"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/tools/model-finder"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/tools/blink-counter"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/tools/warranty-rights"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/tools/quote-check"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/tools/energy-waste"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/my-appliances"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/how-it-works"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/about"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/contact"), lastModified: SITE_UPDATED, changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/privacy-policy"), lastModified: SITE_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/terms"), lastModified: SITE_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    ...FEATURED_PUBLIC_ROUTES.map((route) => ({
      url: absoluteUrl(route.href),
      lastModified: SITE_UPDATED,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
  ];

  const hubs: MetadataRoute.Sitemap = listBrandApplianceCombos().map(({ brand, appliance }) => ({
    url: absoluteUrl(`/diagnose/${brand}/${appliance}`),
    lastModified: SITE_UPDATED,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const trees: MetadataRoute.Sitemap = diagnosticTrees.map((tree) => ({
    url: absoluteUrl(`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`),
    lastModified: new Date(`${tree.lastCheckedAt}T00:00:00.000Z`),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const brandHubs: MetadataRoute.Sitemap = brands.map((brand) => ({
    url: absoluteUrl(`/diagnose/${brand.slug}`),
    lastModified: SITE_UPDATED,
    changeFrequency: "weekly",
    priority: 0.7,
  }));
  const codes: MetadataRoute.Sitemap = errorCodes.map((entry) => ({
    url: absoluteUrl(getEntryPath(entry)),
    lastModified: SITE_UPDATED,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...pages, ...brandHubs, ...hubs, ...trees, ...codes];
}
