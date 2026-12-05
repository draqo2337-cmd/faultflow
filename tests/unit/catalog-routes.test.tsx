import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import BrandsPage from "@/app/brands/page";
import BrandHubPage, { generateStaticParams as brandParams } from "@/app/diagnose/[brand]/page";
import ErrorCodesPage, { metadata as errorCodesMetadata } from "@/app/error-codes/page";
import ErrorCodePage, { generateStaticParams as codeParams } from "@/app/error-codes/[brand]/[code]/page";
import { ErrorCodeBrowser } from "@/components/catalog/ErrorCodeBrowser";
import { errorCodes, filterErrorCodes } from "@/data/error-codes";

describe("catalog routes", () => {
  it("renders a regional brand directory with working hub paths", () => {
    render(<BrandsPage />);
    expect(screen.getByRole("heading", { name: "Appliance brands" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Samsung/ })).toHaveAttribute("href", "/diagnose/samsung");
    expect(screen.getByRole("heading", { name: "American" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "European" })).toBeInTheDocument();
  });

  it("statically enumerates every directory brand and renders its sourced hub", async () => {
    const params = await brandParams();
    expect(params.length).toBeGreaterThanOrEqual(20);
    expect(params).toContainEqual({ brand: "samsung" });
    const page = await BrandHubPage({ params: Promise.resolve({ brand: "samsung" }) });
    render(page);
    expect(screen.getByRole("heading", { name: "Samsung appliance diagnostics" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sourced error codes" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Code guide/ }).length).toBeGreaterThan(0);
  });

  it("defines the canonical error-code directory route and query-aware shell", () => {
    const page = ErrorCodesPage({ searchParams: Promise.resolve({ appliance: "washing-machine" }) });
    expect(page).toBeDefined();
    expect(errorCodesMetadata.alternates).toEqual(expect.objectContaining({ canonical: "/error-codes" }));
  });

  it("filters the directory by source-listed alias and shows the dedicated code guide", async () => {
    const user = userEvent.setup();
    render(<ErrorCodeBrowser entries={errorCodes} />);
    await user.type(screen.getByLabelText("Search codes, brands, models, symptoms"), "E61-04");
    expect(screen.getByText(/1 sourced entry matching/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open code guide" })).toHaveAttribute("href", "/error-codes/siemens/e09");
    expect(filterErrorCodes({ query: "E61-04" })).toHaveLength(1);
  });

  it("statically enumerates unique dedicated pages for every source-cited code entry", async () => {
    const params = await codeParams();
    expect(params).toHaveLength(errorCodes.length);
    expect(new Set(params.map(({ brand, code }) => `${brand}/${code}`)).size).toBe(params.length);
    const page = await ErrorCodePage({ params: Promise.resolve({ brand: "samsung", code: "4c" }) });
    render(page);
    expect(screen.getByRole("heading", { name: /4C — Not filling/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Manufacturer source" })).toBeInTheDocument();
  });
});
