import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Metadata } from "next";
import { describe, expect, it } from "vitest";
import { metadata as aboutMetadata } from "@/app/about/page";
import { metadata as brandsMetadata } from "@/app/brands/page";
import { metadata as contactMetadata } from "@/app/contact/page";
import { metadata as emergencyMetadata } from "@/app/emergency/page";
import { metadata as diagnoseMetadata } from "@/app/diagnose/page";
import { generateMetadata as brandHubMetadata } from "@/app/diagnose/[brand]/page";
import { generateMetadata as applianceHubMetadata } from "@/app/diagnose/[brand]/[appliance]/page";
import { generateMetadata as treeMetadata } from "@/app/diagnose/[brand]/[appliance]/[slug]/page";
import { metadata as errorCodesMetadata } from "@/app/error-codes/page";
import { generateMetadata as errorCodeMetadata } from "@/app/error-codes/[brand]/[code]/page";
import { metadata as fixOrReplaceMetadata } from "@/app/fix-or-replace/page";
import { metadata as howItWorksMetadata } from "@/app/how-it-works/page";
import { metadata as appliancesMetadata } from "@/app/my-appliances/page";
import { metadata as privacyMetadata } from "@/app/privacy-policy/page";
import { metadata as termsMetadata } from "@/app/terms/page";
import { metadata as toolsMetadata } from "@/app/tools/page";
import { metadata as triageHelperMetadata } from "@/app/tools/triage-helper/page";
import { metadata as blinkMetadata } from "@/app/tools/blink-counter/page";
import { metadata as energyMetadata } from "@/app/tools/energy-waste/page";
import { metadata as quoteMetadata } from "@/app/tools/quote-check/page";
import { metadata as warrantyMetadata } from "@/app/tools/warranty-rights/page";
import { errorCodes } from "@/data/error-codes";
import { diagnosticTrees, listBrandApplianceCombos } from "@/data/trees";
import { SITE_DESCRIPTION } from "@/lib/site";
import { absoluteUrl } from "@/lib/seo";

const staticPages = [
  { route: "/emergency", metadata: emergencyMetadata, image: "/emergency/opengraph-image" },
  { route: "/diagnose", metadata: diagnoseMetadata, image: "/diagnose/opengraph-image" },
  { route: "/brands", metadata: brandsMetadata, image: "/brands/opengraph-image" },
  { route: "/error-codes", metadata: errorCodesMetadata, image: "/error-codes/opengraph-image" },
  { route: "/tools", metadata: toolsMetadata, image: "/tools/opengraph-image" },
  { route: "/tools/triage-helper", metadata: triageHelperMetadata, image: "/tools/triage-helper/opengraph-image" },
  { route: "/tools/blink-counter", metadata: blinkMetadata, image: "/tools/blink-counter/opengraph-image" },
  { route: "/tools/energy-waste", metadata: energyMetadata, image: "/tools/energy-waste/opengraph-image" },
  { route: "/tools/quote-check", metadata: quoteMetadata, image: "/tools/quote-check/opengraph-image" },
  { route: "/tools/warranty-rights", metadata: warrantyMetadata, image: "/tools/warranty-rights/opengraph-image" },
  { route: "/fix-or-replace", metadata: fixOrReplaceMetadata, image: "/fix-or-replace/opengraph-image" },
  { route: "/how-it-works", metadata: howItWorksMetadata, image: "/how-it-works/opengraph-image" },
  { route: "/my-appliances", metadata: appliancesMetadata, image: "/my-appliances/opengraph-image" },
  { route: "/about", metadata: aboutMetadata, image: "/opengraph-image" },
  { route: "/contact", metadata: contactMetadata, image: "/opengraph-image" },
  { route: "/privacy-policy", metadata: privacyMetadata, image: "/opengraph-image" },
  { route: "/terms", metadata: termsMetadata, image: "/opengraph-image" },
] as const;

type TestTwitterMetadata = {
  card?: string;
  title?: string;
  description?: string;
  images?: string | { url?: string } | Array<string | { url?: string }>;
};

function twitterMetadata(metadata: Metadata): TestTwitterMetadata | undefined {
  return metadata.twitter as TestTwitterMetadata | undefined;
}

function firstTwitterImage(metadata: Metadata): string | undefined {
  const images = twitterMetadata(metadata)?.images;
  const first = Array.isArray(images) ? images[0] : images;
  return typeof first === "string" ? first : first?.url;
}

function imagePathExists(routePath: string): boolean {
  const relativePath = routePath === "/opengraph-image"
    ? "src/app/opengraph-image.tsx"
    : `src/app${routePath}.tsx`;
  return existsSync(resolve(process.cwd(), relativePath));
}

describe("inner-page social metadata", () => {
  it("uses distinct Open Graph and Twitter titles/descriptions and valid image routes", () => {
    const homeTitle = "FaultFlow — Interactive appliance diagnostics";
    for (const page of staticPages) {
      const twitter = twitterMetadata(page.metadata);
      expect(page.metadata.openGraph?.title, page.route).toEqual(expect.any(String));
      expect(page.metadata.openGraph?.description, page.route).toEqual(expect.any(String));
      expect(page.metadata.alternates?.canonical, page.route).toBe(page.route);
      expect(page.metadata.openGraph?.url, page.route).toBe(page.route);
      expect(twitter?.card, page.route).toBe("summary_large_image");
      expect(twitter?.title, page.route).toBe(page.metadata.openGraph?.title);
      expect(twitter?.description, page.route).toBe(page.metadata.openGraph?.description);
      expect(twitter?.title, page.route).not.toBe(homeTitle);
      expect(twitter?.description, page.route).not.toBe(SITE_DESCRIPTION);
      expect(page.metadata.openGraph?.images, page.route).toEqual(
        expect.arrayContaining([expect.objectContaining({ url: absoluteUrl(page.image) })]),
      );
      expect(twitter?.images, page.route).toContain(absoluteUrl(page.image));
      expect(imagePathExists(page.image), `${page.route} image route`).toBe(true);
    }
  });

  it("adds route-specific images and Twitter copy to dynamic brand, appliance, and tree pages", async () => {
    const brand = await brandHubMetadata({ params: Promise.resolve({ brand: "samsung" }) });
    expect(brand.twitter?.title).toContain("Samsung");
    expect(brand.twitter?.images).toContain(absoluteUrl("/diagnose/samsung/opengraph-image"));
    expect(imagePathExists("/diagnose/[brand]/opengraph-image")).toBe(true);

    const combo = listBrandApplianceCombos()[0];
    expect(combo).toBeDefined();
    const appliance = await applianceHubMetadata({
      params: Promise.resolve({ brand: combo.brand, appliance: combo.appliance }),
    });
    expect(appliance.twitter?.title).toContain("diagnostics");
    expect(appliance.twitter?.images).toContain(
      absoluteUrl(`/diagnose/${combo.brand}/${combo.appliance}/opengraph-image`),
    );
    expect(imagePathExists("/diagnose/[brand]/[appliance]/opengraph-image")).toBe(true);

    const tree = diagnosticTrees[0];
    expect(tree).toBeDefined();
    const diagnostic = await treeMetadata({
      params: Promise.resolve({ brand: tree.brand, appliance: tree.applianceType, slug: tree.slug }),
    });
    expect(diagnostic.twitter?.title).toContain(tree.title);
    expect(diagnostic.twitter?.images).toContain(
      absoluteUrl(`/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}/opengraph-image`),
    );
    expect(imagePathExists("/diagnose/[brand]/[appliance]/[slug]/opengraph-image")).toBe(true);
  });

  it("keeps every canonical error-code title, description, URL, and social image unique", async () => {
    const metadata = await Promise.all(errorCodes.map((entry) => errorCodeMetadata({
      params: Promise.resolve({ brand: entry.brand, code: entry.slug }),
    })));
    const titles = metadata.map((item) => item.title as string);
    const descriptions = metadata.map((item) => item.description as string);
    const canonicals = metadata.map((item) => item.alternates?.canonical as string);
    const images = metadata.map((item) => firstTwitterImage(item));

    expect(new Set(titles).size).toBe(errorCodes.length);
    expect(new Set(descriptions).size).toBe(errorCodes.length);
    expect(new Set(canonicals).size).toBe(errorCodes.length);
    expect(new Set(images).size).toBe(errorCodes.length);
    metadata.forEach((item, index) => {
      const twitter = twitterMetadata(item);
      expect(twitter?.title).toBe(item.openGraph?.title);
      expect(twitter?.description).toBe(item.openGraph?.description);
      expect(twitter?.images).toContain(absoluteUrl(`${canonicals[index]}/opengraph-image`));
    });
    expect(imagePathExists("/error-codes/[brand]/[code]/opengraph-image")).toBe(true);
  });

  it("removes obsolete meta-keywords from global and dynamic page metadata", () => {
    for (const file of [
      "src/app/layout.tsx",
      "src/app/diagnose/[brand]/[appliance]/[slug]/page.tsx",
      "src/app/error-codes/[brand]/[code]/page.tsx",
    ]) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source, file).not.toMatch(/\bkeywords\s*:/);
    }
  });
});
