import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JsonLd } from "@/components/seo/JsonLd";
import sitemap from "@/app/sitemap";
import { brands } from "@/data/catalog";
import { errorCodes, getEntryPath } from "@/data/error-codes";
import { diagnosticTrees } from "@/data/trees";
import { generateMetadata as brandHubMetadata } from "@/app/diagnose/[brand]/page";
import { generateMetadata as codePageMetadata } from "@/app/error-codes/[brand]/[code]/page";
import { generateMetadata as treePageMetadata } from "@/app/diagnose/[brand]/[appliance]/[slug]/page";
import { metadata as modelFinderMetadata } from "@/app/tools/model-finder/page";
import { absoluteUrl, breadcrumbJsonLd, faqPageJsonLd, howToJsonLd } from "@/lib/seo";
import { SITE_VERSION } from "@/lib/site";

describe("SEO helpers", () => {
  it("builds absolute URLs for canonical metadata", () => {
    expect(absoluteUrl("/")).toBe("http://localhost:3000/");
    expect(absoluteUrl("/diagnose")).toBe("http://localhost:3000/diagnose");
    expect(absoluteUrl("diagnose")).toBe("http://localhost:3000/diagnose");
  });

  it("builds positioned breadcrumb JSON-LD", () => {
    const data = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Diagnostics", path: "/diagnose" },
    ]);
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "http://localhost:3000/" },
      { "@type": "ListItem", position: 2, name: "Diagnostics", item: "http://localhost:3000/diagnose" },
    ]);
  });

  it("builds FAQPage JSON-LD", () => {
    const data = faqPageJsonLd([{ question: "What is E18?", answer: "A drainage fault." }]);
    expect(data.mainEntity[0].acceptedAnswer.text).toBe("A drainage fault.");
  });

  it("builds HowTo JSON-LD from the exact visible ordered safe-check text", () => {
    const data = howToJsonLd({
      name: "Safe quick checks for Bosch washer E18",
      description: "A drainage fault.",
      path: "/error-codes/bosch/e18",
      steps: ["Check the filter." , "Confirm the drain hose is not kinked."],
    });
    expect(data).toMatchObject({
      "@type": "HowTo",
      mainEntityOfPage: absoluteUrl("/error-codes/bosch/e18"),
      step: [
        { "@type": "HowToStep", text: "Check the filter." },
        { "@type": "HowToStep", text: "Confirm the drain hose is not kinked." },
      ],
    });
  });

  it("escapes markup inside JSON-LD", () => {
    const { container } = render(<JsonLd data={{ note: "</script><script>alert(1)</script>" }} />);
    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script?.innerHTML).not.toContain("</script>");
    expect(script?.innerHTML).toContain("\\u003c");
  });
});

describe("version metadata", () => {
  it("keeps the published site version in sync with package.json", () => {
    const packageJson = JSON.parse(
      readFileSync(resolve(process.cwd(), "package.json"), "utf8"),
    ) as { version: string };
    expect(SITE_VERSION).toBe(packageJson.version);
  });

  it("includes all v0.4.0 tool pages in the public sitemap", () => {
    const paths = sitemap().map((entry) => new URL(entry.url).pathname);
    expect(paths).toEqual(
      expect.arrayContaining([
        "/tools",
        "/tools/blink-counter",
        "/tools/warranty-rights",
        "/tools/quote-check",
        "/my-appliances",
        "/fix-or-replace",
      ]),
    );
  });
});

describe("catalog page SEO metadata", () => {
  it("provides unique canonical, Open Graph, and Twitter metadata for every brand hub", async () => {
    const canonicalPaths = new Set<string>();
    for (const brand of brands) {
      const path = `/diagnose/${brand.slug}`;
      const metadata = await brandHubMetadata({ params: Promise.resolve({ brand: brand.slug }) });
      canonicalPaths.add(path);
      expect(metadata.alternates?.canonical).toBe(path);
      expect(metadata.openGraph).toMatchObject({
        url: path,
        images: [expect.objectContaining({ url: absoluteUrl(`${path}/opengraph-image`) })],
      });
      expect(metadata.twitter).toMatchObject({
        card: "summary_large_image",
        images: [absoluteUrl(`${path}/opengraph-image`)],
      });
    }
    expect(canonicalPaths.size).toBe(30);
  });

  it("provides canonical, page-specific social cards for every error-code guide", async () => {
    for (const entry of errorCodes) {
      const path = getEntryPath(entry);
      const metadata = await codePageMetadata({
        params: Promise.resolve({ brand: entry.brand, code: entry.slug }),
      });
      expect(metadata.alternates?.canonical).toBe(path);
      expect(metadata.title).toContain(entry.code);
      expect(metadata.openGraph).toMatchObject({
        url: path,
        images: [expect.objectContaining({ url: absoluteUrl(`${path}/opengraph-image`) })],
      });
      expect(metadata.twitter).toMatchObject({ images: [absoluteUrl(`${path}/opengraph-image`)] });
    }
  });

  it("provides canonical, page-specific social cards for all diagnostic trees", async () => {
    for (const tree of diagnosticTrees) {
      const path = `/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}`;
      const metadata = await treePageMetadata({
        params: Promise.resolve({ brand: tree.brand, appliance: tree.applianceType, slug: tree.slug }),
      });
      expect(metadata.alternates?.canonical).toBe(path);
      expect(metadata.openGraph).toMatchObject({
        url: path,
        images: [expect.objectContaining({ url: absoluteUrl(`${path}/opengraph-image`) })],
      });
      expect(metadata.twitter).toMatchObject({ images: [absoluteUrl(`${path}/opengraph-image`)] });
    }
  });

  it("gives Model Finder its own canonical, social metadata, and generated OG route", () => {
    const path = "/tools/model-finder";
    const imageUrl = absoluteUrl(`${path}/opengraph-image`);
    expect(modelFinderMetadata.alternates?.canonical).toBe(path);
    expect(modelFinderMetadata.openGraph).toMatchObject({
      url: path,
      images: [expect.objectContaining({ url: imageUrl })],
    });
    expect(modelFinderMetadata.twitter).toMatchObject({ images: [imageUrl] });
    expect(existsSync(resolve(process.cwd(), "src/app/tools/model-finder/opengraph-image.tsx"))).toBe(true);
  });

  it("marks unknown brand and code pages noindex", async () => {
    const brandMetadata = await brandHubMetadata({ params: Promise.resolve({ brand: "not-a-real-brand" }) });
    const codeMetadata = await codePageMetadata({
      params: Promise.resolve({ brand: "bosch", code: "not-a-real-code" }),
    });
    expect(brandMetadata.robots).toMatchObject({ index: false, follow: false });
    expect(codeMetadata.robots).toMatchObject({ index: false, follow: false });
  });
});
