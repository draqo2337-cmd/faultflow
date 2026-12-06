"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { formatMessage } from "./dictionary";
import { DEFAULT_LOCALE, getLocaleDirection, isLocaleCode, LOCALE_COOKIE_NAME, LOCALE_STORAGE_KEY, type LocaleCode } from "./locales";
import type { MessageKey } from "./messages/en";

interface I18nContextValue {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
  t: (key: MessageKey, values?: Readonly<Record<string, string | number>>) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => undefined,
  t: (key, values) => formatMessage(DEFAULT_LOCALE, key, values),
});

function readCookieLocale(): LocaleCode | undefined {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE_NAME}=([^;]+)`));
  const value = match?.[1];
  return isLocaleCode(value) ? value : undefined;
}

function persistLocale(locale: LocaleCode): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Private browsing and storage policies must not block language selection.
  }
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function I18nProvider({ children, initialLocale = DEFAULT_LOCALE }: { children: ReactNode; initialLocale?: LocaleCode }) {
  const [locale, updateLocale] = useState<LocaleCode>(initialLocale);

  useEffect(() => {
    let cancelled = false;
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    } catch {
      // Fall through to the first-party preference cookie.
    }
    const restored = (isLocaleCode(saved) ? saved : readCookieLocale()) ?? initialLocale;
    queueMicrotask(() => {
      if (!cancelled) updateLocale(restored);
    });
    return () => { cancelled = true; };
  }, [initialLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = getLocaleDirection(locale);
  }, [locale]);

  const setLocale = useCallback((next: LocaleCode) => {
    if (!isLocaleCode(next)) return;
    persistLocale(next);
    updateLocale(next);
  }, []);

  const value = useMemo<I18nContextValue>(() => ({
    locale,
    setLocale,
    t: (key, values) => formatMessage(locale, key, values),
  }), [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export function TranslatedText({ id, values }: { id: MessageKey; values?: Readonly<Record<string, string | number>> }) {
  const { t } = useI18n();
  return <>{t(id, values)}</>;
}
