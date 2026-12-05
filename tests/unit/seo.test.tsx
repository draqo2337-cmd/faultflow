import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JsonLd } from "@/components/seo/JsonLd";
import sitemap from "@/app/sitemap";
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
