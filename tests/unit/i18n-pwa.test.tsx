import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmergencyMode } from "@/components/emergency/EmergencyMode";
import { ContactForm } from "@/components/contact/ContactForm";
import { BlinkCounter } from "@/components/tools/BlinkCounter";
import { ModelFinderTool } from "@/components/tools/ModelFinderTool";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { OfflineIndicator } from "@/components/pwa/OfflineIndicator";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import manifest from "@/app/manifest";
import { I18nProvider, useI18n } from "@/lib/i18n/i18n-context";
import { DICTIONARIES, en, formatMessage, type MessageKey } from "@/lib/i18n/dictionary";
import { LOCALES, LOCALE_COOKIE_NAME, LOCALE_STORAGE_KEY, getLocaleDirection } from "@/lib/i18n/locales";
import { MarketProvider } from "@/lib/market/market-context";

let originalOnLineDescriptor: PropertyDescriptor | undefined;
let originalServiceWorkerDescriptor: PropertyDescriptor | undefined;

beforeEach(() => {
  document.cookie = `${LOCALE_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
  originalOnLineDescriptor = Object.getOwnPropertyDescriptor(window.navigator, "onLine");
  originalServiceWorkerDescriptor = Object.getOwnPropertyDescriptor(window.navigator, "serviceWorker");
});

afterEach(() => {
  if (originalOnLineDescriptor) Object.defineProperty(window.navigator, "onLine", originalOnLineDescriptor);
  else Reflect.deleteProperty(window.navigator, "onLine");
  if (originalServiceWorkerDescriptor) Object.defineProperty(window.navigator, "serviceWorker", originalServiceWorkerDescriptor);
  else Reflect.deleteProperty(window.navigator, "serviceWorker");
});

function LocaleProbe() {
  const { locale, setLocale, t } = useI18n();
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="title">{t("home.title")}</span>
      <button type="button" onClick={() => setLocale("fa")}>Set Persian</button>
    </div>
  );
}

function ServiceWorkerHarness({ fetchImpl, cacheMatch }: {
  fetchImpl: (request: unknown) => Promise<Response>;
  cacheMatch: (request: unknown, options?: unknown) => Promise<Response | undefined>;
}) {
  const listeners = new Map<string, (event: unknown) => void>();
  const cache = { match: vi.fn(cacheMatch), put: vi.fn(async () => undefined), add: vi.fn(async () => undefined) };
  const cacheStore = {
    open: vi.fn(async () => cache),
    keys: vi.fn(async () => ["faultflow-v0.6.0-shell-v1"]),
    delete: vi.fn(async () => true),
  };
  const self = {
    location: { origin: "https://faultflow.test" },
    clients: { claim: vi.fn(async () => undefined) },
    skipWaiting: vi.fn(async () => undefined),
    addEventListener: (type: string, handler: (event: unknown) => void) => listeners.set(type, handler),
  };
  const source = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");
  runInNewContext(source, { self, caches: cacheStore, fetch: fetchImpl, URL, Response, Promise });
  return { listeners, cache, cacheStore, self };
}

describe("FaultFlow internationalization", () => {
  it("registers exactly ten native-name locales and gives only Arabic and Persian RTL direction", () => {
    expect(LOCALES.map(({ code }) => code)).toEqual(["en", "es", "fr", "de", "nl", "fi", "zh", "ar", "fa", "tr"]);
    expect(LOCALES.every((locale) => locale.nativeName.length > 0)).toBe(true);
    expect(LOCALES.filter(({ direction }) => direction === "rtl").map(({ code }) => code)).toEqual(["ar", "fa"]);
    expect(getLocaleDirection("ar")).toBe("rtl");
    expect(getLocaleDirection("fa")).toBe("rtl");
    for (const locale of ["en", "es", "fr", "de", "nl", "fi", "zh", "tr"] as const) {
      expect(getLocaleDirection(locale)).toBe("ltr");
    }
  });

  it("keeps every locale dictionary complete and placeholder-compatible with English", () => {
    const keys = Object.keys(en).sort();
    for (const locale of LOCALES) {
      const dictionary = DICTIONARIES[locale.code];
      expect(Object.keys(dictionary).sort(), locale.code).toEqual(keys);
      for (const key of keys as MessageKey[]) {
        const expectedVariables = [...(en[key].matchAll(/\{([A-Za-z0-9_]+)\}/g))].map((match) => match[1]).sort();
        const translatedVariables = [...((dictionary[key] ?? "").matchAll(/\{([A-Za-z0-9_]+)\}/g))].map((match) => match[1]).sort();
        expect(translatedVariables, `${locale.code}.${key}`).toEqual(expectedVariables);
        expect(dictionary[key]?.trim().length, `${locale.code}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("includes the localized Flowy drag/pat hint and Phase 5 reaction copy in every locale", () => {
    const phaseFiveKeys = ["flowy.mascotHint", "flowy.jetpack", "flowy.fridgeSlip"] as const satisfies MessageKey[];
    for (const locale of LOCALES) {
      const dictionary = DICTIONARIES[locale.code];
      for (const key of phaseFiveKeys) {
        expect(dictionary[key]?.trim().length, `${locale.code}.${key}`).toBeGreaterThan(0);
      }
    }
    expect(en["flowy.mascotHint"]).toContain("drag me around");
    expect(en["flowy.jetpack"]).toBe("Wheee! Fast scrolling!");
    expect(en["flowy.fridgeSlip"]).toBe("Oops... meant to do that!");
  });

  it("falls back to English when a locale message is missing and interpolates values safely", () => {
    const spanish = DICTIONARIES.es;
    const saved = spanish["home.title"];
    delete spanish["home.title"];
    try {
      expect(formatMessage("es", "home.title")).toBe(en["home.title"]);
    } finally {
      spanish["home.title"] = saved;
    }
    expect(formatMessage("es", "diagnostic.stepOf", { step: 2, total: 8 })).toContain("2");
    expect(formatMessage("es", "diagnostic.stepOf", { step: 2, total: 8 })).toContain("8");
  });

  it("renders English deterministically before hydration, restores saved locale, and persists locale plus document direction", async () => {
    const serverMarkup = renderToString(<I18nProvider><LocaleProbe /></I18nProvider>);
    expect(serverMarkup).toContain("Fix appliances safely");
    localStorage.setItem(LOCALE_STORAGE_KEY, "ar");
    const user = userEvent.setup();
    render(<I18nProvider><LocaleProbe /></I18nProvider>);
    await waitFor(() => {
      expect(screen.getByTestId("locale")).toHaveTextContent("ar");
      expect(document.documentElement.lang).toBe("ar");
      expect(document.documentElement.dir).toBe("rtl");
    });
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getByTestId("title")).toHaveTextContent("أصلح أجهزتك بأمان");
    await user.click(screen.getByRole("button", { name: "Set Persian" }));
    await waitFor(() => {
      expect(screen.getByTestId("locale")).toHaveTextContent("fa");
      expect(document.documentElement.lang).toBe("fa");
      expect(document.documentElement.dir).toBe("rtl");
    });
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("fa");
    expect(document.cookie).toContain(`${LOCALE_COOKIE_NAME}=fa`);
    expect(document.documentElement.lang).toBe("fa");
    expect(document.documentElement.dir).toBe("rtl");
  });

  it("presents translated safety instructions and accessible contact labels in a selected locale", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <MarketProvider><EmergencyMode /></MarketProvider>
        <ContactForm />
        <LanguageSwitcher mobile />
      </I18nProvider>,
    );
    await user.selectOptions(screen.getByRole("combobox", { name: "Language" }), "es");
    expect(await screen.findByRole("heading", { name: "Ponte a salvo primero" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Fuga de agua o inundación/i }));
    expect(screen.getByText(/Aléjate del agua estancada/)).toBeInTheDocument();
    expect(screen.getByLabelText("¿Sobre qué trata?")).toBeInTheDocument();
    expect(screen.getByLabelText(/Correo electrónico/)).toBeInTheDocument();
  });

  it("localizes the Blink Counter's appliance selectors and primary touch controls", async () => {
    const user = userEvent.setup();
    render(<I18nProvider><LanguageSwitcher mobile /><BlinkCounter /></I18nProvider>);
    await user.selectOptions(screen.getByRole("combobox", { name: "Language" }), "es");
    expect(await screen.findByRole("heading", { name: "Tu electrodoméstico" })).toBeInTheDocument();
    expect(screen.getByLabelText("Marca")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Contar manualmente" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Escanear con la cámara" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restablecer contador" })).toHaveClass("min-h-[44px]");
  });

  it("localizes Model Finder controls in Spanish and applies RTL when Persian is selected", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <LanguageSwitcher mobile />
        <MarketProvider><ModelFinderTool codes={[]} /></MarketProvider>
      </I18nProvider>,
    );
    const language = screen.getByRole("combobox", { name: "Language" });
    await user.selectOptions(language, "es");
    expect(await screen.findByRole("heading", { name: "Elige tu electrodoméstico" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Tipo de electrodoméstico" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Elige un electrodoméstico" })).toBeInTheDocument();

    await user.selectOptions(language, "fa");
    await waitFor(() => expect(document.documentElement).toHaveAttribute("dir", "rtl"));
    expect(screen.getByRole("heading", { name: "وسیلهٔ خود را انتخاب کنید" })).toBeInTheDocument();
  });

  it("keeps the native-language selector reachable with a 48px mobile target", () => {
    render(<I18nProvider><LanguageSwitcher mobile /></I18nProvider>);
    const selector = screen.getByRole("combobox", { name: "Language" });
    expect(selector).toHaveClass("min-h-[48px]");
    expect(screen.getAllByRole("option")).toHaveLength(10);
    expect(screen.getByRole("option", { name: "العربية" })).toHaveAttribute("lang", "ar");
  });
});

describe("offline PWA behavior", () => {
  it("declares an installable standalone manifest with same-origin SVG icons", () => {
    const definition = manifest();
    expect(definition.display).toBe("standalone");
    expect(definition.start_url).toContain("/");
    expect(definition.icons?.length).toBeGreaterThan(0);
    expect(definition.icons?.every((icon) => icon.src === "/icon.svg" && icon.type === "image/svg+xml")).toBe(true);
  });

  it("registers the same-origin service worker without blocking app content", async () => {
    const register = vi.fn().mockResolvedValue({ scope: "https://faultflow.test/" });
    Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { register } });
    render(<PwaRegister />);
    await waitFor(() => expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/" }));
  });

  it("shows an offline status banner when connectivity is unavailable and translates it", async () => {
    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: false });
    render(<I18nProvider initialLocale="fi"><OfflineIndicator /></I18nProvider>);
    expect(await screen.findByRole("status")).toHaveTextContent("Et ole verkossa");
  });

  it("never intercepts any API request or POST and serves a cached page on a network failure", async () => {
    const cached = new Response("cached emergency page", { status: 200 });
    const sw = ServiceWorkerHarness({ fetchImpl: vi.fn().mockRejectedValue(new Error("offline")), cacheMatch: vi.fn().mockResolvedValue(cached) });
    const handler = sw.listeners.get("fetch");
    expect(handler).toBeDefined();

    const postEvent = { request: { method: "POST", url: "https://faultflow.test/api/votes", mode: "cors" }, respondWith: vi.fn() };
    handler?.(postEvent);
    expect(postEvent.respondWith).not.toHaveBeenCalled();

    const apiEvent = { request: { method: "GET", url: "https://faultflow.test/api/repair-costs", mode: "cors" }, respondWith: vi.fn() };
    handler?.(apiEvent);
    expect(apiEvent.respondWith).not.toHaveBeenCalled();

    let responsePromise: Promise<Response> | undefined;
    const pageEvent = {
      request: { method: "GET", url: "https://faultflow.test/emergency?scenario=water", mode: "navigate" },
      respondWith: (response: Promise<Response>) => { responsePromise = response; },
    };
    handler?.(pageEvent);
    expect(responsePromise).toBeDefined();
    await expect(responsePromise).resolves.toBe(cached);
    expect(sw.cache.match).toHaveBeenCalledWith(pageEvent.request, { ignoreSearch: true });
  });

  it("uses network-first for pages and caches successful same-origin responses", async () => {
    const live = new Response("live page", { status: 200 });
    const fetchImpl = vi.fn().mockResolvedValue(live);
    const sw = ServiceWorkerHarness({ fetchImpl, cacheMatch: vi.fn() });
    const handler = sw.listeners.get("fetch");
    let responsePromise: Promise<Response> | undefined;
    const request = { method: "GET", url: "https://faultflow.test/tools/blink-counter", mode: "navigate" };
    handler?.({ request, respondWith: (response: Promise<Response>) => { responsePromise = response; } });
    await expect(responsePromise).resolves.toBe(live);
    expect(fetchImpl).toHaveBeenCalledWith(request);
    expect(sw.cache.put).toHaveBeenCalledWith(request, expect.any(Response));
  });
});
