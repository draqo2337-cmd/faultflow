import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import BrandsPage from "@/app/brands/page";
import DiagnoseIndexPage from "@/app/diagnose/page";
import BrandHubPage, { generateStaticParams as brandParams } from "@/app/diagnose/[brand]/page";
import ErrorCodesPage, { metadata as errorCodesMetadata } from "@/app/error-codes/page";
import ErrorCodePage, { generateMetadata as codeMetadata, generateStaticParams as codeParams } from "@/app/error-codes/[brand]/[code]/page";
import { ErrorCodeBrowser } from "@/components/catalog/ErrorCodeBrowser";
import { errorCodes, filterErrorCodes, findErrorCode } from "@/data/error-codes";
import { brands } from "@/data/catalog";
import { getSiteMetrics } from "@/lib/metrics";
import { makeErrorCodeBrowserEntries } from "@/lib/catalog/error-code-browser";

const browserEntries = makeErrorCodeBrowserEntries(errorCodes);

describe("catalog routes", () => {
  it("renders a market-grouped brand directory with working hub paths", () => {
    render(<BrandsPage />);
    expect(screen.getByRole("heading", { name: "Appliance brands" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Samsung/ })).toHaveAttribute("href", "/diagnose/samsung");
    expect(screen.getByRole("heading", { name: "US" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "UK & EU" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Global" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Whirlpool/ })).toHaveTextContent("Listed categories: Washing machine, Dishwasher, Refrigerator & freezer, Clothes dryer");
  });

  it("statically enumerates every directory brand and renders its sourced hub", async () => {
    const params = await brandParams();
    expect(params).toHaveLength(30);
    expect(params).toContainEqual({ brand: "samsung" });
    for (const brand of ["aeg", "zanussi", "hotpoint", "hoover", "smeg", "grundig"]) {
      expect(params).toContainEqual({ brand });
    }
    const page = await BrandHubPage({ params: Promise.resolve({ brand: "samsung" }) });
    render(page);
    expect(screen.getByRole("heading", { name: "Samsung appliance diagnostics" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sourced error codes" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Code guide/ }).length).toBeGreaterThan(0);
  });

  it("renders the new EU/UK hub with source-market context and listed categories", async () => {
    const page = await BrandHubPage({ params: Promise.resolve({ brand: "hoover" }) });
    render(page);

    expect(screen.getByRole("heading", { name: "Hoover appliance diagnostics" })).toBeInTheDocument();
    expect(screen.getByText(/Support-source market: UK & EU/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Washing machines/ })).toHaveAttribute("href", "/error-codes?brand=hoover&appliance=washing-machine");
  });

  it("defines the canonical error-code directory route and query-aware shell", () => {
    const page = ErrorCodesPage({ searchParams: Promise.resolve({ appliance: "washing-machine" }) });
    expect(page).toBeDefined();
    expect(errorCodesMetadata.alternates).toEqual(expect.objectContaining({ canonical: "/error-codes" }));
    const { container } = render(page);
    expect(screen.getByRole("link", { name: "Where is my model number?" })).toHaveAttribute("href", "/tools/model-finder");
    const metrics = getSiteMetrics();
    expect(screen.getByText(`${metrics.errorCodeEntries} catalog entries · ${metrics.categoriesCovered} appliance categories · ${metrics.brandsListed} brands listed`)).toBeInTheDocument();
    const structuredData = [...container.querySelectorAll('script[type="application/ld+json"]')]
      .map((script) => JSON.parse(script.textContent ?? "{}") as { "@type"?: string; numberOfItems?: number });
    expect(structuredData.find((item) => item["@type"] === "CollectionPage")?.numberOfItems).toBe(metrics.errorCodeEntries);
  });

  it("keeps every brand discoverable through the directory and error-code selector", () => {
    const directory = render(<BrandsPage />);
    const directoryHrefs = new Set([...directory.container.querySelectorAll("a")].map((link) => link.getAttribute("href")));
    for (const brand of brands) expect(directoryHrefs.has(`/diagnose/${brand.slug}`), brand.slug).toBe(true);
    directory.unmount();

    const diagnosis = render(<DiagnoseIndexPage />);
    expect(diagnosis.container.textContent).toContain(`Browse all ${brands.length} manufacturers`);
    expect(within(diagnosis.container).getByRole("link", { name: /brand directory/ })).toHaveAttribute("href", "/brands");
    diagnosis.unmount();

    const catalog = render(<ErrorCodeBrowser entries={browserEntries} />);
    const brandSelect = within(catalog.container).getByLabelText("Brand");
    for (const brand of brands) {
      expect(within(brandSelect).getByRole("option", { name: new RegExp(`^${brand.name}$`) }), brand.slug).toBeInTheDocument();
    }
  });

  it("filters the directory by source-listed alias and shows the dedicated code guide", async () => {
    const user = userEvent.setup();
    render(<ErrorCodeBrowser entries={browserEntries} />);
    const search = screen.getByLabelText("Search codes, brands, models, symptoms");
    expect(search).not.toHaveClass("outline-none");
    await user.type(search, "E61-04");
    expect(screen.getByText(/1 sourced entry matching/i)).toBeInTheDocument();
    const guideLink = screen.getByRole("link", { name: "Open code guide" });
    expect(guideLink).toHaveAttribute("href", "/error-codes/siemens/e09");
    expect(guideLink).toHaveClass("min-h-11");
    expect(screen.getByRole("link", { name: /Manufacturer source/ })).toHaveClass("min-h-11");
    expect(filterErrorCodes({ query: "E61-04" })).toHaveLength(1);
  });

  it("uses a scan-friendly result list while keeping scope badges and manufacturer evidence visible", () => {
    const entry = findErrorCode("samsung", "4c2");
    expect(entry).toBeDefined();
    const { container } = render(<ErrorCodeBrowser entries={makeErrorCodeBrowserEntries([entry!])} />);
    const resultList = container.querySelector("section[aria-label='Error-code catalog'] > ul");
    expect(resultList).toHaveClass("divide-y", "border-y");
    expect(within(resultList as HTMLElement).getByRole("article")).not.toHaveClass("rounded-xl");
    expect(within(resultList as HTMLElement).getByText("General brand guidance")).toBeInTheDocument();
    expect(within(resultList as HTMLElement).getByRole("link", { name: /Manufacturer source/ })).toHaveAttribute("href", entry!.source.url);
  });

  it("filters by tree availability and sorts code entries by code", async () => {
    const user = userEvent.setup();
    const treeEntry = errorCodes.find((entry) => entry.linkedTreeSlug);
    const noTreeEntry = errorCodes.find((entry) => !entry.linkedTreeSlug);
    expect(treeEntry).toBeDefined();
    expect(noTreeEntry).toBeDefined();
    render(<ErrorCodeBrowser entries={makeErrorCodeBrowserEntries([noTreeEntry!, treeEntry!])} />);
    await user.selectOptions(screen.getByLabelText("Interactive tree"), "yes");
    expect(screen.getByText(/1 sourced entry/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Interactive tree"), "no");
    expect(screen.getByText(/1 sourced entry/i)).toBeInTheDocument();

    const fourC = errorCodes.find((entry) => entry.brand === "samsung" && entry.slug === "4c");
    const f20 = errorCodes.find((entry) => entry.brand === "whirlpool" && entry.slug === "f20");
    const sortedView = render(<ErrorCodeBrowser entries={makeErrorCodeBrowserEntries([f20!, fourC!])} initialSort="code" />);
    expect(sortedView.getAllByRole("article")[0]?.textContent).toContain("4C");
    await user.selectOptions(within(sortedView.container).getByLabelText("Sort by"), "brand");
    expect(sortedView.getAllByRole("article")[0]?.textContent).toContain("Samsung");
  });

  it("keeps model scope concise on summary cards", () => {
    const entry = findErrorCode("samsung", "4c2");
    expect(entry).toBeDefined();
    render(<ErrorCodeBrowser entries={makeErrorCodeBrowserEntries([entry!])} />);
    expect(screen.getByText("General brand guidance")).toBeInTheDocument();
    expect(screen.queryByText(/^Model scope:/i)).not.toBeInTheDocument();
  });

  it("keeps the browser projection materially smaller than full canonical records", () => {
    expect(browserEntries).toHaveLength(400);
    const projectedBytes = Buffer.byteLength(JSON.stringify(browserEntries));
    const canonicalBytes = Buffer.byteLength(JSON.stringify(errorCodes));
    expect(projectedBytes).toBeLessThan(canonicalBytes * 0.75);
    expect(browserEntries[0]).not.toHaveProperty("safeQuickChecks");
    expect(browserEntries[0]).toHaveProperty("sourceUrl");
  });

  it("paginates the catalog and announces the current page", async () => {
    const user = userEvent.setup();
    render(<ErrorCodeBrowser entries={browserEntries} />);
    expect(screen.getByText(/Page 1 of/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Next/ }));
    expect(screen.getByText(/Page 2 of/)).toBeInTheDocument();
  });

  it("mirrors catalog pagination chevrons in RTL", () => {
    const { container } = render(<div dir="rtl"><ErrorCodeBrowser entries={browserEntries} /></div>);
    const previous = screen.getByRole("button", { name: /Previous/ });
    const next = screen.getByRole("button", { name: /Next/ });
    expect(previous.querySelector("svg")).toHaveClass("rtl:rotate-180");
    expect(next.querySelector("svg")).toHaveClass("rtl:rotate-180");
    expect(container.querySelector("[dir='rtl']")).toBeInTheDocument();
  });

  it("statically enumerates unique canonical pages and legacy redirects for source-cited codes", async () => {
    const params = await codeParams();
    expect(new Set(params.map(({ brand, code }) => `${brand}/${code}`)).size).toBe(params.length);
    expect(params.filter(({ brand, code }) => findErrorCode(brand, code)?.slug === code)).toHaveLength(errorCodes.length);
    for (const entry of errorCodes) {
      for (const code of [entry.slug, ...(entry.legacySlugs ?? [])]) {
        expect(params, `${entry.brand}/${code}`).toContainEqual({ brand: entry.brand, code });
      }
    }
    expect(params).toContainEqual({ brand: "samsung", code: "4e" });
    expect(await codeMetadata({ params: Promise.resolve({ brand: "samsung", code: "4e" }) })).toEqual(
      expect.objectContaining({ alternates: expect.objectContaining({ canonical: "/error-codes/samsung/4c" }) }),
    );
    await expect(ErrorCodePage({ params: Promise.resolve({ brand: "samsung", code: "4e" }) })).rejects.toThrow(/NEXT_REDIRECT/);
    const page = await ErrorCodePage({ params: Promise.resolve({ brand: "samsung", code: "4c" }) });
    render(page);
    expect(screen.getByRole("heading", { name: /4C — Not filling/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Manufacturer source" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What People Actually Paid" })).toBeInTheDocument();
  });

  it("links code guides to their brand hub and same-brand appliance codes with matching HowTo data", async () => {
    const entry = errorCodes.find((candidate) => candidate.brand === "samsung" && candidate.appliance === "washing-machine");
    expect(entry).toBeDefined();
    const page = await ErrorCodePage({ params: Promise.resolve({ brand: entry!.brand, code: entry!.slug }) });
    const { container } = render(page);

    expect(screen.getByRole("link", { name: "Samsung diagnostics" })).toHaveAttribute("href", "/diagnose/samsung");
    expect(screen.getByRole("heading", { name: /More Samsung.*codes/ })).toBeInTheDocument();
    expect(container.querySelector(`a[href^="/error-codes/${entry!.brand}/"]`)).toBeInTheDocument();

    const structuredData = [...container.querySelectorAll('script[type="application/ld+json"]')]
      .map((script) => JSON.parse(script.textContent ?? "{}") as { "@type"?: string; step?: { text: string }[]; dateModified?: string });
    const howTo = structuredData.find((item) => item["@type"] === "HowTo");
    const article = structuredData.find((item) => item["@type"] === "Article");
    expect(howTo?.step?.map((step) => step.text)).toEqual(entry!.safeQuickChecks);
    expect(article).not.toHaveProperty("dateModified");
  });

  it("shows explicit confidence badges for general and model-series-cited code scopes", async () => {
    const generalPage = await ErrorCodePage({ params: Promise.resolve({ brand: "aeg", code: "e10" }) });
    const general = render(generalPage);
    expect(screen.getByText("General brand guidance")).toBeInTheDocument();
    expect(screen.getByLabelText(/does not name exact affected model series/i)).toBeInTheDocument();
    general.unmount();

    const citedPage = await ErrorCodePage({ params: Promise.resolve({ brand: "hoover", code: "e02" }) });
    render(citedPage);
    expect(screen.getByText("Model series cited")).toBeInTheDocument();
    expect(screen.getByLabelText(/names one or more affected model series/i)).toBeInTheDocument();
  });
});
