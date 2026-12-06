"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, ExternalLink, Info, Mail } from "lucide-react";
import { applianceCategories } from "@/data/catalog";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  assessWarrantyRights,
  generateWarrantyClaimEmail,
  UK_NATIONS,
  WARRANTY_REGIONS,
  type WarrantyFormInput,
  type WarrantyRegion,
} from "@/lib/tools/warranty-rights";

const INPUT_CLASS = "mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink";

const INITIAL_FORM: WarrantyFormInput = {
  region: "",
  purchaseDate: "",
  warrantyEndDate: "",
  ukNation: "",
  country: "",
  brand: "",
  applianceType: "",
  issueSummary: "",
  paidWithCreditCard: false,
};

export function WarrantyRightsTool() {
  const { t } = useI18n();
  const [form, setForm] = useState<WarrantyFormInput>(INITIAL_FORM);
  const [today, setToday] = useState<Date | null>(null);
  const [emailGenerated, setEmailGenerated] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [hasDiagnosticContext, setHasDiagnosticContext] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const regionParam = params.get("region");
    const region = WARRANTY_REGIONS.includes(regionParam as WarrantyRegion)
      ? regionParam as WarrantyRegion
      : "";
    const brand = params.get("brand")?.trim().slice(0, 80) ?? "";
    const applianceSlug = params.get("appliance");
    const applianceType = applianceCategories.find((item) => item.slug === applianceSlug)?.label ?? "";
    const issueSummary = params.get("issue")?.trim().slice(0, 1200) ?? "";
    const hasContext = Boolean(brand || applianceType || issueSummary);
    if (!region && !hasContext) return;

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setForm((previous) => ({ ...previous, region, brand, applianceType, issueSummary }));
      setHasDiagnosticContext(hasContext);
    });
    return () => { cancelled = true; };
  }, []);

  const assessment = useMemo(
    () => today ? assessWarrantyRights(form, today) : null,
    [form, today],
  );
  const complete = Boolean(
    today && form.region && form.purchaseDate && form.brand.trim() && form.applianceType &&
    form.issueSummary.trim() && (form.region !== "UK" || form.ukNation) &&
    assessment?.status !== "invalid-date",
  );
  const email = useMemo(() => generateWarrantyClaimEmail(form), [form]);

  function update<K extends keyof WarrantyFormInput>(key: K, value: WarrantyFormInput[K]): void {
    setToday((current) => current ?? new Date());
    setForm((previous) => ({ ...previous, [key]: value }));
    setEmailGenerated(false);
    setCopyStatus("");
  }

  function handleGenerate(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!complete) return;
    setEmailGenerated(true);
    setCopyStatus("");
  }

  async function handleCopy(): Promise<void> {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(email);
      setCopyStatus("Email copied to your clipboard.");
    } catch {
      let copied = false;
      let textarea: HTMLTextAreaElement | undefined;
      try {
        textarea = document.createElement("textarea");
        textarea.value = email;
        textarea.setAttribute("readonly", "true");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand?.("copy") ?? false;
      } catch {
        copied = false;
      } finally {
        textarea?.remove();
      }
      setCopyStatus(
        copied
          ? "Email copied to your clipboard."
          : "Automatic copying is unavailable. Select the email text and copy it manually.",
      );
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
      <section aria-labelledby="warranty-form-title" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
        <h2 id="warranty-form-title" className="text-lg font-semibold text-ink">{t("tools.ui.purchaseAppliance")}</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">A few details help create a region-aware starting point. Do not include payment-card numbers or other sensitive details.</p>
        {hasDiagnosticContext && (
          <p className="mt-3 rounded-lg border border-primary-200 bg-primary-50 p-3 text-xs leading-5 text-primary-900">
            Diagnostic context was carried over for convenience. Confirm or edit it, and enter your actual purchase date and warranty paperwork; neither was assumed.
          </p>
        )}

        <form onSubmit={handleGenerate} className="mt-5 space-y-4">
          <label htmlFor="warranty-region" className="block text-sm font-medium text-ink">
            {t("tools.ui.region")}
            <select
              id="warranty-region"
              required
              value={form.region}
              onChange={(event) => {
                const region = event.target.value as WarrantyRegion | "";
                update("region", region);
                if (region !== "UK") update("ukNation", "");
                if (region !== "Asia/Other") update("country", "");
              }}
              className={INPUT_CLASS}
            >
              <option value="">{t("tools.ui.chooseRegion")}</option>
              {WARRANTY_REGIONS.map((region) => <option key={region} value={region}>{region === "US" ? t("tools.ui.regionUS") : region === "UK" ? t("tools.ui.regionUK") : region === "EU" ? t("tools.ui.regionEU") : t("tools.ui.regionAsiaOther")}</option>)}
            </select>
          </label>

          {form.region === "UK" && (
            <label htmlFor="uk-nation" className="block text-sm font-medium text-ink">
              {t("tools.ui.ukNation")}
              <select
                id="uk-nation"
                required
                value={form.ukNation}
                onChange={(event) => update("ukNation", event.target.value as WarrantyFormInput["ukNation"])}
                className={INPUT_CLASS}
              >
                <option value="">{t("tools.ui.chooseNation")}</option>
                {UK_NATIONS.map((nation) => <option key={nation} value={nation}>{nation}</option>)}
              </select>
            </label>
          )}

          {form.region === "Asia/Other" && (
            <label htmlFor="warranty-country" className="block text-sm font-medium text-ink">
              {t("tools.ui.countryTerritoryOptional")}
              <input
                id="warranty-country"
                value={form.country}
                onChange={(event) => update("country", event.target.value)}
                maxLength={80}
                className={INPUT_CLASS}
                placeholder="For example, Japan or Singapore"
              />
            </label>
          )}

          <label htmlFor="purchase-date" className="block text-sm font-medium text-ink">
            {t("tools.ui.purchaseDate")}
            <input
              id="purchase-date"
              type="date"
              required
              value={form.purchaseDate}
              onChange={(event) => update("purchaseDate", event.target.value)}
              className={INPUT_CLASS}
            />
          </label>

          <label htmlFor="warranty-end-date" className="block text-sm font-medium text-ink">
            {t("tools.ui.warrantyEndDate")}
            <input
              id="warranty-end-date"
              type="date"
              value={form.warrantyEndDate}
              onChange={(event) => update("warrantyEndDate", event.target.value)}
              className={INPUT_CLASS}
            />
            <span className="mt-1 block text-xs font-normal leading-5 text-ink-soft">This lets the tool compare the actual written end date instead of assuming every brand offers the same warranty.</span>
          </label>

          <label htmlFor="warranty-brand" className="block text-sm font-medium text-ink">
            {t("tools.brand")}
            <input
              id="warranty-brand"
              required
              value={form.brand}
              onChange={(event) => update("brand", event.target.value)}
              maxLength={80}
              className={INPUT_CLASS}
              placeholder="Enter the brand"
            />
          </label>

          <label htmlFor="warranty-appliance" className="block text-sm font-medium text-ink">
            {t("tools.ui.applianceTypeLabel")}
            <select
              id="warranty-appliance"
              required
              value={form.applianceType}
              onChange={(event) => update("applianceType", event.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">{t("tools.ui.chooseApplianceType")}</option>
              {applianceCategories.map((item) => <option key={item.slug} value={item.label}>{item.label}</option>)}
            </select>
          </label>

          <label htmlFor="warranty-issue" className="block text-sm font-medium text-ink">
            {t("tools.ui.issueSummary")}
            <textarea
              id="warranty-issue"
              required
              value={form.issueSummary}
              onChange={(event) => update("issueSummary", event.target.value)}
              maxLength={1200}
              rows={4}
              className="mt-1.5 block min-h-28 w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
              placeholder="Describe what stopped working and when it began."
            />
          </label>

          <fieldset>
            <legend className="text-sm font-medium text-ink">{t("tools.ui.paymentMethod")}</legend>
            <label className="mt-2 flex min-h-[48px] cursor-pointer items-center gap-3 rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={form.paidWithCreditCard}
                onChange={(event) => update("paidWithCreditCard", event.target.checked)}
                className="h-5 w-5 shrink-0 accent-primary-600"
              />
              {t("tools.ui.paidCreditCard")}
            </label>
            {form.paidWithCreditCard && (
              <p className="mt-2 rounded-lg border border-primary-200 bg-primary-50 p-3 text-sm leading-6 text-primary-900">
                Some cards may offer additional benefits. Check your issuer’s current guide for the exact eligibility, coverage, and claim deadline; this is not guaranteed.
              </p>
            )}
          </fieldset>

          <button
            type="submit"
            disabled={!complete}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-action px-4 font-semibold text-white hover:bg-action-hover disabled:cursor-not-allowed disabled:bg-canvas-muted disabled:text-ink-soft"
          >
            <Mail aria-hidden="true" className="h-4 w-4" />
            {t("tools.ui.generateClaimEmail")}
          </button>
        </form>
      </section>

      <div className="space-y-6">
        <section aria-labelledby="warranty-guidance-title" aria-live="polite" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Info aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-primary-700" />
            <div>
              <h2 id="warranty-guidance-title" className="text-lg font-semibold text-ink">{t("tools.ui.regionalPoint")}</h2>
              {assessment ? (
                <>
                  <p className="mt-3 text-base font-semibold text-ink">{assessment.title}</p>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">{assessment.summary}</p>
                  {form.region === "UK" && (
                    <p className="mt-3 rounded-lg border border-safety-300 bg-safety-50 p-3 text-sm leading-6 text-ink-soft">
                      UK statutory rights are generally pursued against the seller. A manufacturer warranty is a separate promise and may have different terms.
                    </p>
                  )}
                  {assessment.sources.length > 0 && (
                    <ul className="mt-4 space-y-2" aria-label="Official and consumer-rights sources">
                      {assessment.sources.map((source) => (
                        <li key={source.url}>
                          <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline">
                            {source.publisher}: {source.label}
                            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p className="mt-2 text-sm leading-6 text-ink-soft">Choose a region and enter a purchase date to see a qualified summary. Coverage always depends on the exact product, seller, warranty wording, and local rules.</p>
              )}
            </div>
          </div>
        </section>

        <section aria-labelledby="claim-email-title" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-primary-700">
                <Mail aria-hidden="true" className="h-4 w-4" />
                {t("tools.ui.emailGenerator")}
              </div>
              <h2 id="claim-email-title" className="mt-2 text-lg font-semibold text-ink">A clear, polite request</h2>
            </div>
            {emailGenerated && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line bg-canvas px-3 text-sm font-semibold text-ink hover:border-primary-500 hover:bg-primary-50"
              >
                {copyStatus.startsWith("Email copied") ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
                {t("tools.ui.copyEmail")}
              </button>
            )}
          </div>
          {emailGenerated ? (
            <>
              <pre className="mt-4 max-h-[34rem] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-canvas-muted p-4 font-sans text-sm leading-6 text-ink">{email}</pre>
              <p role="status" aria-live="polite" className="mt-3 min-h-6 text-sm text-ink-soft">{copyStatus}</p>
            </>
          ) : (
            <p className="mt-3 text-sm leading-6 text-ink-soft">Complete the required fields and generate your draft. It will stay in this page; nothing is sent or saved.</p>
          )}
        </section>
      </div>
    </div>
  );
}
