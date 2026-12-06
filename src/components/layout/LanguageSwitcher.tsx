"use client";

import { LOCALES } from "@/lib/i18n/locales";
import { useI18n } from "@/lib/i18n/i18n-context";

export function LanguageSwitcher({ mobile = false, id = "faultflow-language" }: { mobile?: boolean; id?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <label htmlFor={id} className={mobile ? "block text-xs font-semibold text-ink-soft" : "hidden lg:block"}>
      <span className={mobile ? "" : "sr-only"}>{t("nav.language")}</span>
      <select
        id={id}
        aria-label={t("nav.language")}
        value={locale}
        onChange={(event) => setLocale(event.target.value as (typeof LOCALES)[number]["code"])}
        className={mobile
          ? "mt-1 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink"
          : "min-h-11 max-w-[9.5rem] rounded-md border border-line bg-canvas px-2 text-xs font-medium text-ink"}
      >
        {LOCALES.map((item) => (
          <option key={item.code} value={item.code} lang={item.code}>
            {item.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
