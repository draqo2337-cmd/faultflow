"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Search, ShieldCheck } from "lucide-react";
import { DiagnosticDiagram } from "@/components/diagnostic/diagrams/DiagnosticDiagram";
import { findRatingPlateGuide } from "@/data/model-finder-guides";
import { applianceCategories, brandBySlug, brands } from "@/data/catalog";
import { decodeModelNumber } from "@/lib/model-number-decoder";
import { getOfficialRecallPortal } from "@/lib/recalls/official-portals";
import { useMarket } from "@/lib/market/market-context";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { CatalogAppliance } from "@/types/catalog";

export interface ModelFinderCode {
  brand: string;
  appliance: CatalogAppliance;
  code: string;
  title: string;
  href: string;
  meaning?: string;
  sourceTitle?: string;
  sourcePublisher?: string;
  sourceUrl?: string;
}

interface Props {
  codes: readonly ModelFinderCode[];
}

const FIELD_CLASS = "mt-1.5 block min-h-12 w-full rounded-md border border-line bg-canvas px-3 text-ink";

function modelQuickAddHref(brand: string, appliance: CatalogAppliance, modelNumber: string): string {
  const params = new URLSearchParams({ brand, appliance });
  if (modelNumber.trim()) params.set("model", modelNumber.trim());
  return `/my-appliances?${params.toString()}`;
}

function errorCodeBrowseHref(brand: string, appliance: CatalogAppliance): string {
  const params = new URLSearchParams({ brand, appliance });
  return `/error-codes?${params.toString()}`;
}

export function ModelFinderTool({ codes }: Props) {
  const { locale, t } = useI18n();
  const [modelNumber, setModelNumber] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedAppliance, setSelectedAppliance] = useState<CatalogAppliance | "">("");
  const { market } = useMarket();
  const recallPortal = getOfficialRecallPortal(market);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      const brand = brands.find((item) => item.slug === params.get("brand"))?.slug ?? "";
      const appliance = applianceCategories.find((item) => item.slug === params.get("appliance"))?.slug ?? "";
      const model = params.get("model")?.trim().slice(0, 120) ?? "";
      if (brand) setSelectedBrand(brand);
      if (appliance) setSelectedAppliance(appliance);
      if (model) setModelNumber(model);
    });
    return () => { cancelled = true; };
  }, []);

  const guess = useMemo(() => decodeModelNumber(modelNumber), [modelNumber]);

  const activeBrand = selectedBrand || guess?.brand || "";
  const activeAppliance = selectedAppliance || guess?.appliance || "";
  const brandInfo = brandBySlug(activeBrand);
  const categoryInfo = applianceCategories.find((category) => category.slug === activeAppliance);
  const guide = activeBrand && activeAppliance
    ? findRatingPlateGuide(activeBrand, activeAppliance as CatalogAppliance)
    : undefined;
  const matchingCodes = useMemo(
    () => codes.filter((entry) => entry.brand === activeBrand && entry.appliance === activeAppliance),
    [codes, activeBrand, activeAppliance],
  );
  const relatedCodes = matchingCodes.slice(0, 5);
  const issueReferences = matchingCodes.filter((entry) => entry.sourceUrl?.startsWith("https://")).slice(0, 3);
  const quickAddHref = activeBrand && activeAppliance
    ? modelQuickAddHref(activeBrand, activeAppliance as CatalogAppliance, modelNumber)
    : "/my-appliances";

  function updateModelNumber(value: string): void {
    setModelNumber(value);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-canvas p-5 sm:p-6" aria-labelledby="model-finder-controls">
        <h2 id="model-finder-controls" className="text-xl font-semibold text-ink">{t("tools.ui.chooseApplianceModel")}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-soft">
          Select the appliance and brand, or enter the model number first for a cautious prefix hint. The code suggestions below are brand-and-category matches, not confirmation that a code applies to your exact model.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <label className="text-sm font-medium text-ink">
            {t("tools.ui.applianceTypeLabel")}
            <select
              aria-label={t("tools.ui.applianceTypeLabel")}
              value={activeAppliance}
              onChange={(event) => setSelectedAppliance(event.target.value as CatalogAppliance | "")}
              className={FIELD_CLASS}
            >
              <option value="">{t("tools.ui.chooseAppliance")}</option>
              {applianceCategories.map((category) => <option key={category.slug} value={category.slug}>{category.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-ink">
            {t("tools.brand")}
            <select
              aria-label={t("tools.brand")}
              value={activeBrand}
              onChange={(event) => setSelectedBrand(event.target.value)}
              className={FIELD_CLASS}
            >
              <option value="">{t("tools.ui.chooseBrand")}</option>
              {brands.map((brand) => <option key={brand.slug} value={brand.slug}>{brand.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-ink">
            {t("tools.ui.modelNumber")} <span className="font-normal text-ink-soft">{t("tools.ui.optional")}</span>
            <input
              aria-label={t("tools.ui.modelNumber")}
              type="text"
              autoComplete="off"
              maxLength={120}
              value={modelNumber}
              onChange={(event) => updateModelNumber(event.target.value)}
              placeholder="e.g. WGG244A0GB"
              className={FIELD_CLASS}
            />
          </label>
        </div>
      </section>

      {modelNumber.trim() && (
        <section aria-live="polite" aria-labelledby="model-number-hint" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Search aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary-700" />
            <div className="min-w-0">
              <h2 id="model-number-hint" className="font-semibold text-ink">{t("tools.ui.modelPrefixHint")}</h2>
              {guess ? (
                <>
                  <p className="mt-1 text-sm leading-6 text-ink">
                    Likely {brandBySlug(guess.brand)?.name ?? guess.brand} {applianceCategories.find((item) => item.slug === guess.appliance)?.label ?? guess.appliance} · Market hint: {guess.marketHint === "Unknown" ? "unknown" : guess.marketHint}.
                  </p>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">This is a prefix-based clue, not an official decoder or fault-code compatibility check. {guess.marketHintNote}</p>
                  {guess.manufacturerModelUrl && guess.manufacturerModelTitle && (
                    <a href={guess.manufacturerModelUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary-700 hover:underline">
                      Check {guess.manufacturerModelTitle} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                    </a>
                  )}
                </>
              ) : (
                <p className="mt-1 text-sm leading-6 text-ink-soft">No supported prefix rule matched this text. Choose the brand and appliance manually; model formats vary by product and region.</p>
              )}
            </div>
          </div>
        </section>
      )}

      {activeBrand && activeAppliance ? (
        <section className="rounded-xl border border-line bg-canvas p-5 sm:p-6" aria-labelledby="rating-plate-heading">
          <h2 id="rating-plate-heading" className="text-xl font-semibold text-ink">{t("tools.ui.ratingPlate")}</h2>
          <p className="mt-1 text-sm text-ink-soft">{brandInfo?.name} · {categoryInfo?.label}</p>
          <DiagnosticDiagram id="rating-plate-locations" highlightAppliance={activeAppliance as CatalogAppliance} />
          {guide ? (
            <div className="mt-4 rounded-lg border border-primary-200 bg-primary-50 p-4">
              {locale !== "en" && <p className="mb-2 text-xs leading-5 text-ink-soft">{t("technical.sourceLanguageNote")}</p>}
              <h3 className="font-semibold text-ink">Manufacturer-published location guidance</h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6 text-ink">
                {guide.locations.map((location) => <li key={location}>{location}</li>)}
              </ol>
              <p className="mt-3 text-sm leading-6 text-ink-soft">{guide.scopeNote}</p>
              {guide.exactModelNote && <p className="mt-2 text-sm leading-6 text-ink-soft">{guide.exactModelNote}</p>}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                <a href={guide.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1 font-semibold text-primary-700 hover:underline">
                  {guide.sourceTitle} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
                {guide.exactModelUrl && guide.exactModelTitle && (
                  <a href={guide.exactModelUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1 font-semibold text-primary-700 hover:underline">
                    {guide.exactModelTitle} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-4 rounded-lg border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">
              We do not have manufacturer-specific location guidance for this brand and appliance yet. The diagram shows common areas only; it is not an exact guide for your unit. Check the model manual or the manufacturer&apos;s support site. Do not remove covers to find a label.
            </p>
          )}
        </section>
      ) : (
        <section className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-ink">{t("tools.ui.ratingPlateGuide")}</h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">Choose an appliance and brand to see any sourced location guidance. Label positions vary by model; do not remove covers to look for one.</p>
          <DiagnosticDiagram id="rating-plate-locations" />
        </section>
      )}

      {activeBrand && activeAppliance && brandInfo && categoryInfo && (
        <section className="rounded-xl border border-line bg-canvas p-5 sm:p-6" aria-labelledby="model-finder-next-steps">
          <h2 id="model-finder-next-steps" className="text-xl font-semibold text-ink">Continue with {brandInfo.name} {categoryInfo.plural.toLocaleLowerCase()}</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={`/diagnose/${activeBrand}`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover">
              {brandInfo.name} brand hub <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link href={quickAddHref} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold text-primary-700 hover:bg-canvas-muted">
              Prefill My Appliances <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link href={errorCodeBrowseHref(activeBrand, activeAppliance)} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold text-primary-700 hover:bg-canvas-muted">
              Browse all matching codes <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6">
            <h3 className="font-semibold text-ink">Published code guides for this brand and appliance</h3>
            <p className="mt-1 text-sm leading-6 text-ink-soft">These links match the selected brand and category only. Check each guide&apos;s model-scope note and your exact manual before treating a code as applicable.</p>
            {relatedCodes.length > 0 ? (
              <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
                {relatedCodes.map((entry) => (
                  <li key={`${entry.brand}-${entry.appliance}-${entry.code}-${entry.href}`}>
                    <Link href={entry.href} className="flex min-h-12 items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-canvas-muted">
                      <span><span className="font-mono font-semibold text-primary-700">{entry.code}</span><span className="ml-2 text-ink">{entry.title}</span></span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-soft">No matching brand-and-category code guide is currently listed.</p>
            )}
          </div>
        </section>
      )}

      <section id="recall-known-issues" className="scroll-mt-24 rounded-xl border border-line bg-canvas p-5 sm:p-6" aria-labelledby="recall-known-issues-title">
        <div className="flex items-start gap-3">
          <ShieldCheck aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-primary-700" />
          <div className="min-w-0">
            <h2 id="recall-known-issues-title" className="text-xl font-semibold text-ink">Recall &amp; documented issue check</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Official portal for {recallPortal.region}. FaultFlow does not query this registry or determine recall status. Search the exact brand and model there, then follow the official notice if one matches.
            </p>
            <a href={recallPortal.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover">
              Open {recallPortal.name} <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <h3 className="font-semibold text-ink">Source-cited issue references</h3>
          {issueReferences.length > 0 && locale !== "en" && <p className="mt-2 text-xs leading-5 text-ink-soft">{t("technical.sourceLanguageNote")}</p>}
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            Existing FaultFlow error-code guides may describe manufacturer-documented fault patterns for your selection. These references are not recall findings, do not establish how common an issue is, and may not apply to your exact model.
          </p>
          {activeBrand && activeAppliance && issueReferences.length > 0 ? (
            <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
              {issueReferences.map((entry) => (
                <li key={`${entry.brand}-${entry.appliance}-${entry.code}`} className="p-3">
                  <Link href={entry.href} className="font-semibold text-primary-700 underline underline-offset-2">
                    {entry.code}: {entry.title}
                  </Link>
                  {entry.meaning && <p className="mt-1 text-sm leading-5 text-ink-soft">{entry.meaning}</p>}
                  <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-primary-700 underline underline-offset-2">
                    {entry.sourceTitle ?? entry.sourcePublisher ?? "Cited source"} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-lg border border-line bg-canvas-muted p-3 text-sm leading-6 text-ink-soft">
              {activeBrand && activeAppliance
                ? "No source-cited issue reference is available for this brand and appliance selection. This does not mean there is no recall or known issue; check the official portal and exact model manual."
                : "Choose a brand and appliance above to see any matching source-cited issue references."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
