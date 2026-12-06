export const LOCALES = [
  { code: "en", nativeName: "English", englishName: "English", direction: "ltr" },
  { code: "es", nativeName: "Español", englishName: "Spanish", direction: "ltr" },
  { code: "fr", nativeName: "Français", englishName: "French", direction: "ltr" },
  { code: "de", nativeName: "Deutsch", englishName: "German", direction: "ltr" },
  { code: "nl", nativeName: "Nederlands", englishName: "Dutch", direction: "ltr" },
  { code: "fi", nativeName: "Suomi", englishName: "Finnish", direction: "ltr" },
  { code: "zh", nativeName: "中文", englishName: "Chinese (Simplified)", direction: "ltr" },
  { code: "ar", nativeName: "العربية", englishName: "Arabic", direction: "rtl" },
  { code: "fa", nativeName: "فارسی", englishName: "Persian", direction: "rtl" },
  { code: "tr", nativeName: "Türkçe", englishName: "Turkish", direction: "ltr" },
] as const;

export type LocaleCode = (typeof LOCALES)[number]["code"];
export type TextDirection = (typeof LOCALES)[number]["direction"];

export const DEFAULT_LOCALE: LocaleCode = "en";
export const LOCALE_STORAGE_KEY = "faultflow.locale";
export const LOCALE_COOKIE_NAME = "faultflow_locale";

export function isLocaleCode(value: unknown): value is LocaleCode {
  return typeof value === "string" && LOCALES.some((locale) => locale.code === value);
}

export function getLocaleDirection(locale: LocaleCode): TextDirection {
  return LOCALES.find((item) => item.code === locale)?.direction ?? "ltr";
}
