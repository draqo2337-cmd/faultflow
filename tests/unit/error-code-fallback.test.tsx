import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ErrorCodeBrowser } from "@/components/catalog/ErrorCodeBrowser";
import { ErrorCodeNoScriptFallback } from "@/components/catalog/ErrorCodeNoScriptFallback";
import { errorCodes } from "@/data/error-codes";
import { makeErrorCodeBrowserEntries } from "@/lib/catalog/error-code-browser";
import { FixOrReplaceNoScriptFallback } from "@/components/tools/FixOrReplaceNoScriptFallback";

const browserEntries = makeErrorCodeBrowserEntries(errorCodes);

describe("error-code directory no-JavaScript fallback", () => {
  it("emits a first page of source-cited code guides as server-rendered HTML", () => {
    const markup = renderToStaticMarkup(<ErrorCodeNoScriptFallback entries={errorCodes} />);
    const first = errorCodes[0];

    expect(markup).toContain("<noscript>");
    expect(markup).toMatch(/Catalog listing \(JavaScript disabled\)/i);
    expect(markup).toContain(first.title);
    expect(markup).toContain(`/error-codes/${first.brand}/${first.slug}`);
    expect(markup).toContain(first.source.url);
    expect(markup).toMatch(/first 25 source-cited entries/i);
  });

  it("finds code spellings with spaces and punctuation", () => {
    render(<ErrorCodeBrowser entries={browserEntries} initialQuery="f 11" />);
    expect(screen.getAllByText("F11").length).toBeGreaterThan(0);
  });

  it("shows the guided fallback when a code query has no results", () => {
    render(<ErrorCodeBrowser entries={browserEntries} initialQuery="faultflow-unknown-482" />);
    expect(screen.getByRole("heading", { name: "No matching codes" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Count the blinking lights/i })).toHaveAttribute("href", "/tools/blink-counter");
    expect(screen.getByRole("link", { name: "Symptoms" })).toHaveAttribute("href", "/diagnose");
    expect(screen.getByRole("link", { name: "Brands" })).toHaveAttribute("href", "/brands");
    expect(screen.getByRole("link", { name: /Request a missing code or model/i })).toHaveAttribute("href", "/contact");
  });

  it("keeps the fix-or-replace page useful without its interactive calculator", () => {
    const markup = renderToStaticMarkup(<FixOrReplaceNoScriptFallback />);

    expect(markup).toContain("<noscript>");
    expect(markup).toMatch(/interactive calculator needs JavaScript/i);
    expect(markup).toMatch(/appliance-specific guidance below/i);
    expect(markup).toMatch(/compare written local quotes/i);
  });
});
