import { ar } from "./messages/ar";
import { de } from "./messages/de";
import { en, type MessageKey } from "./messages/en";
import { es } from "./messages/es";
import { fa } from "./messages/fa";
import { fi } from "./messages/fi";
import { fr } from "./messages/fr";
import { nl } from "./messages/nl";
import { tr } from "./messages/tr";
import { zh } from "./messages/zh";
import type { LocaleCode } from "./locales";

export { en };
export type { MessageKey };

export const DICTIONARIES: Record<LocaleCode, Partial<Record<MessageKey, string>>> = {
  en,
  es,
  fr,
  de,
  nl,
  fi,
  zh,
  ar,
  fa,
  tr,
};

export function formatMessage(
  locale: LocaleCode,
  key: MessageKey,
  values?: Readonly<Record<string, string | number>>,
): string {
  const template = DICTIONARIES[locale][key] ?? en[key] ?? key;
  if (!values) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : placeholder,
  );
}
