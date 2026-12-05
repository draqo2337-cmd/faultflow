import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ErrorCodeNoScriptFallback } from "@/components/catalog/ErrorCodeNoScriptFallback";
import { errorCodes } from "@/data/error-codes";
import { FixOrReplaceNoScriptFallback } from "@/components/tools/FixOrReplaceNoScriptFallback";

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

  it("keeps the fix-or-replace page useful without its interactive calculator", () => {
    const markup = renderToStaticMarkup(<FixOrReplaceNoScriptFallback />);

    expect(markup).toContain("<noscript>");
    expect(markup).toMatch(/interactive calculator needs JavaScript/i);
    expect(markup).toMatch(/appliance-specific guidance below/i);
    expect(markup).toMatch(/compare written local quotes/i);
  });
});
