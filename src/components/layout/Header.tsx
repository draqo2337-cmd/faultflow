"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Search, ShieldAlert, Wrench, X } from "lucide-react";
import { OPEN_SEARCH_EVENT } from "@/components/search/SearchTrigger";
import { lockSearchDialog } from "@/components/search/search-dialog-lock";
import type { SearchableItem } from "@/lib/search/trees";
import { MARKET_CURRENCY_LABEL, MARKET_LABEL, MARKETS } from "@/lib/market/market";
import { useMarket } from "@/lib/market/market-context";
import { useI18n } from "@/lib/i18n/i18n-context";
import { SITE_NAME } from "@/lib/site";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";

const FIND_LINKS = [
  { href: "/diagnose", labelKey: "nav.diagnostics" },
  { href: "/error-codes", labelKey: "nav.errorCodes" },
  { href: "/brands", labelKey: "nav.brands" },
];

const TOOLS_LINKS = [
  { href: "/tools", labelKey: "nav.allTools" },
  { href: "/tools/triage-helper", labelKey: "nav.symptomHelper" },
  { href: "/tools/blink-counter", labelKey: "nav.blinkCounter" },
  { href: "/tools/quote-check", labelKey: "nav.quoteShield" },
  { href: "/fix-or-replace", labelKey: "nav.fixReplace" },
  { href: "/tools/warranty-rights", labelKey: "nav.warranty" },
  { href: "/tools/model-finder", labelKey: "nav.modelFinder" },
  { href: "/my-appliances", labelKey: "nav.myAppliances" },
];

const EMERGENCY_HREF = "/emergency";

const DeferredSearchDialog = lazy(() =>
  import("@/components/search/SearchDialog").then((module) => ({ default: module.SearchDialog })),
);

function findIsActive(pathname: string): boolean {
  return ["/diagnose", "/error-codes", "/brands"].some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

function toolsIsActive(pathname: string): boolean {
  return ["/tools", "/my-appliances", "/fix-or-replace"].some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

function SearchDialogFallback({ loading, onClose, onRetry, closeLabel }: {
  loading: boolean;
  onClose: () => void;
  onRetry: () => void;
  closeLabel: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const releaseBackground = lockSearchDialog(rootRef.current);
    panelRef.current?.focus();
    return releaseBackground;
  }, []);

  function trapAndClose(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = panelRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), [href]");
    if (!focusable?.length) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={rootRef}
      data-search-dialog-root
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 pt-[8vh] backdrop-blur-sm sm:pt-[12vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-loading-title"
        tabIndex={-1}
        onKeyDown={trapAndClose}
        className="animate-dialog-in w-full max-w-xl rounded-2xl border border-line bg-canvas p-5 text-ink shadow-2xl"
      >
        <h2 id="search-loading-title" className="sr-only">Search FaultFlow</h2>
        <p role="status" aria-live="polite" aria-busy={loading} className="text-sm leading-6 text-ink-soft">
          {loading ? "Loading search…" : "Search could not be loaded."}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          {!loading && <button type="button" onClick={onRetry} className="min-h-11 rounded-md px-3 font-semibold text-primary-700 transition-colors hover:bg-primary-50 active:scale-[0.98] motion-reduce:transform-none focus-visible:outline">Try again</button>}
          <button type="button" onClick={onClose} aria-label={closeLabel} className="min-h-11 rounded-md border border-line bg-canvas px-4 font-semibold text-ink transition-colors hover:bg-canvas-muted active:scale-[0.98] motion-reduce:transform-none focus-visible:outline">Close</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function MarketSelect({ id, market, setMarket, mobile = false }: {
  id: string;
  market: (typeof MARKETS)[number];
  setMarket: (value: (typeof MARKETS)[number]) => void;
  mobile?: boolean;
}) {
  const { t } = useI18n();
  return (
    <label htmlFor={id} className={mobile ? "block text-xs font-semibold text-ink-soft" : "hidden items-center lg:flex"}>
      <span className={mobile ? "" : "sr-only"}>{t("nav.market")}</span>
      <select
        id={id}
        aria-label={mobile ? undefined : t("nav.market")}
        value={market}
        onChange={(event) => setMarket(event.target.value as (typeof MARKETS)[number])}
        className={mobile
          ? "mt-1 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink"
          : "min-h-11 max-w-[8.5rem] rounded-md border border-line bg-canvas px-2 text-xs font-medium text-ink"}
      >
        {MARKETS.map((item) => (
          <option key={item} value={item}>
            {mobile ? `${MARKET_LABEL[item]} · ${MARKET_CURRENCY_LABEL[item]}` : `${item} · ${MARKET_CURRENCY_LABEL[item]}`}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Shared site header with accessible navigation pillars, search, and a focus-managed mobile drawer. */
export function Header() {
  const pathname = usePathname();
  const { market, setMarket } = useMarket();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTrees, setSearchTrees] = useState<readonly SearchableItem[] | null>(null);
  const [searchLoadFailed, setSearchLoadFailed] = useState(false);
  const searchLoadRef = useRef<Promise<readonly SearchableItem[]> | null>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const findMenuRef = useRef<HTMLDetailsElement>(null);
  const desktopSearchButtonRef = useRef<HTMLButtonElement>(null);
  const searchReturnFocusRef = useRef<HTMLElement | null>(null);
  const wasSearchOpenRef = useRef(false);

  const openSearch = useCallback(() => {
    searchReturnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!searchReturnFocusRef.current) searchReturnFocusRef.current = desktopSearchButtonRef.current;
    if (findMenuRef.current) findMenuRef.current.open = false;
    setMenuOpen(false);
    setSearchOpen(true);
    setSearchLoadFailed(false);
    if (searchTrees || searchLoadRef.current) return;
    searchLoadRef.current = import("@/data/search-index")
      .then(({ globalSearchIndex }) => {
        setSearchTrees(globalSearchIndex);
        return globalSearchIndex;
      })
      .catch(() => {
        searchLoadRef.current = null;
        setSearchLoadFailed(true);
        return [];
      });
  }, [searchTrees]);

  useEffect(() => {
    function closeFindDropdown(event: PointerEvent): void {
      const menu = findMenuRef.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    function closeFindDropdownOnEscape(event: KeyboardEvent): void {
      const menu = findMenuRef.current;
      if (event.key !== "Escape" || !menu?.open) return;
      event.preventDefault();
      menu.open = false;
      menu.querySelector<HTMLElement>("summary")?.focus();
    }
    document.addEventListener("pointerdown", closeFindDropdown);
    document.addEventListener("keydown", closeFindDropdownOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeFindDropdown);
      document.removeEventListener("keydown", closeFindDropdownOnEscape);
    };
  }, []);

  useEffect(() => {
    if (findMenuRef.current) findMenuRef.current.open = false;
  }, [pathname]);

  useEffect(() => {
    const wasOpen = wasSearchOpenRef.current;
    wasSearchOpenRef.current = searchOpen;
    if (!wasOpen || searchOpen) return;
    const target = searchReturnFocusRef.current;
    const restoreTimer = window.setTimeout(() => {
      if (target?.isConnected && !target.closest("[inert]")) target.focus();
      else desktopSearchButtonRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(restoreTimer);
  }, [searchOpen]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
    }
    function onOpenSearch(): void {
      openSearch();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpenSearch);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpenSearch);
    };
  }, [openSearch]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerRef.current?.querySelector<HTMLElement>("[data-close-menu]")?.focus();

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [menuOpen]);

  function retrySearchLoad(): void {
    searchLoadRef.current = null;
    setSearchLoadFailed(false);
    openSearch();
  }

  function closeMenu(): void {
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur print:hidden">
      <nav aria-label={t("nav.main")} className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 rounded-md font-semibold tracking-tight text-ink" aria-label={`${SITE_NAME} home`}>
          <Wrench aria-hidden="true" className="h-5 w-5 text-primary-600" />
          <span className="text-lg">{SITE_NAME}</span>
        </Link>

        <ul className="ms-2 hidden items-center gap-1 lg:flex">
          <li>
            <details ref={findMenuRef} className="group relative">
              <summary
                aria-current={findIsActive(pathname) ? "page" : undefined}
                className={`inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 [&::-webkit-details-marker]:hidden ${findIsActive(pathname) ? "bg-primary-50 text-primary-800" : "text-ink-soft hover:bg-canvas-muted hover:text-ink"}`}
              >
                {t("nav.findProblem")} <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="absolute start-0 top-full z-50 mt-2 w-56 rounded-xl border border-line bg-canvas p-2 shadow-lg">
                {FIND_LINKS.map((item) => (
                  <li key={item.href}><Link href={item.href} className="flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-canvas-muted">{t(item.labelKey as "nav.diagnostics" | "nav.errorCodes" | "nav.brands")}</Link></li>
                ))}
              </ul>
            </details>
          </li>
          <li>
            <Link href="/tools" aria-current={toolsIsActive(pathname) ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition-colors ${toolsIsActive(pathname) ? "bg-primary-50 text-primary-800" : "text-ink-soft hover:bg-canvas-muted hover:text-ink"}`}>
              {t("nav.tools")}
            </Link>
          </li>
          <li>
            <Link href={EMERGENCY_HREF} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-pro-800 transition-colors hover:bg-pro-50" aria-label={t("nav.emergencyGuidance")}>
              <ShieldAlert aria-hidden="true" className="h-4 w-4" />{t("nav.emergency")}
            </Link>
          </li>
        </ul>

        <div className="ms-auto flex items-center gap-2">
          <MarketSelect id="desktop-market" market={market} setMarket={setMarket} />
          <LanguageSwitcher />
          <button
            ref={desktopSearchButtonRef}
            type="button"
            onClick={openSearch}
            aria-label={t("nav.searchAria")}
            aria-haspopup="dialog"
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-canvas px-2.5 text-sm text-ink-soft transition-colors hover:border-primary-500 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 active:scale-[0.99] motion-reduce:transform-none lg:px-3"
          >
            <Search aria-hidden="true" className="h-5 w-5" />
            <span className="hidden lg:inline">{t("nav.search")}</span>
            <kbd className="hidden rounded border border-line bg-canvas-muted px-1.5 py-0.5 font-sans text-[11px] lg:inline-block">Ctrl K</kbd>
          </button>
          <div className="hidden lg:block"><ThemeToggle /></div>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? "mobile-nav" : undefined}
            aria-label={menuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-line bg-canvas text-ink-soft hover:border-primary-500 hover:text-ink lg:hidden"
          >
            {menuOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label={t("nav.closeMenu")} onClick={closeMenu} className="absolute inset-0 h-full w-full bg-slate-950/50" />
          <aside
            id="mobile-nav"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("nav.navigationMenu")}
            className="animate-dialog-in absolute inset-y-0 end-0 flex h-dvh w-[min(88vw,24rem)] flex-col overflow-y-auto border-s border-line bg-canvas p-4 shadow-2xl sm:p-5"
          >
            <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line pb-3">
              <span className="font-semibold text-ink">{t("nav.menu")}</span>
              <button type="button" data-close-menu onClick={closeMenu} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line text-ink hover:bg-canvas-muted" aria-label={t("nav.closeMenu")}>
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <button type="button" onClick={openSearch} aria-haspopup="dialog" className="mt-4 flex min-h-[52px] items-center gap-3 rounded-xl border border-line bg-canvas-muted px-4 text-start text-ink-soft hover:border-primary-400">
              <Search aria-hidden="true" className="h-5 w-5 text-primary-700" />
              <span className="flex-1 text-sm font-medium">{t("nav.searchGuides")}</span>
              <span aria-hidden="true" className="text-lg">›</span>
            </button>

            <div className="mt-5 grid gap-4 rounded-xl border border-line bg-canvas-muted p-3">
              <MarketSelect id="mobile-market" market={market} setMarket={setMarket} mobile />
              <LanguageSwitcher mobile id="mobile-language" />
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-ink-soft">{t("nav.appearance")}</span>
                <ThemeToggle />
              </div>
            </div>

            <nav aria-label="Menu links" className="mt-5 space-y-5">
              <section aria-labelledby="find-menu-heading">
                <h2 id="find-menu-heading" className="px-2 text-xs font-bold uppercase tracking-wider text-ink-soft">{t("nav.findProblem")}</h2>
                <ul className="mt-1 space-y-1">
                  {FIND_LINKS.map((item) => (
                    <li key={item.href}><Link href={item.href} onClick={closeMenu} aria-current={pathname === item.href ? "page" : undefined} className="flex min-h-[48px] items-center rounded-lg px-3 font-medium text-ink hover:bg-canvas-muted">{t(item.labelKey as "nav.diagnostics" | "nav.errorCodes" | "nav.brands")}</Link></li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="tools-menu-heading">
                <h2 id="tools-menu-heading" className="px-2 text-xs font-bold uppercase tracking-wider text-ink-soft">{t("nav.tools")}</h2>
                <ul className="mt-1 grid grid-cols-2 gap-1">
                  {TOOLS_LINKS.map((item) => (
                    <li key={item.href}><Link href={item.href} onClick={closeMenu} aria-current={pathname === item.href ? "page" : undefined} className="flex min-h-[48px] items-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-canvas-muted">{t(item.labelKey as "nav.allTools" | "nav.symptomHelper" | "nav.blinkCounter" | "nav.quoteShield" | "nav.fixReplace" | "nav.warranty" | "nav.modelFinder" | "nav.myAppliances")}</Link></li>
                  ))}
                </ul>
              </section>
              <Link href={EMERGENCY_HREF} onClick={closeMenu} className="flex min-h-[52px] items-center gap-2 rounded-xl border border-pro-300 bg-pro-50 px-4 font-semibold text-pro-900 hover:bg-pro-100" aria-label={t("nav.emergencyGuidance")}>
                <ShieldAlert aria-hidden="true" className="h-5 w-5" />{t("nav.emergencyGuidance")}
              </Link>
            </nav>
          </aside>
        </div>
      )}

      {searchOpen && !searchTrees && (
        <SearchDialogFallback loading={!searchLoadFailed} onClose={() => setSearchOpen(false)} onRetry={retrySearchLoad} closeLabel={t("search.close")} />
      )}
      {searchOpen && searchTrees && (
        <Suspense fallback={<SearchDialogFallback loading onClose={() => setSearchOpen(false)} onRetry={retrySearchLoad} closeLabel={t("search.close")} />}>
          <DeferredSearchDialog trees={searchTrees} open onClose={() => setSearchOpen(false)} restoreFocus={false} />
        </Suspense>
      )}
    </header>
  );
}
