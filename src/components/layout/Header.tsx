"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Search, ShieldAlert, Wrench, X } from "lucide-react";
import { SearchDialog } from "@/components/search/SearchDialog";
import { OPEN_SEARCH_EVENT } from "@/components/search/SearchTrigger";
import type { SearchableItem } from "@/lib/search/trees";
import { MARKET_CURRENCY_LABEL, MARKET_LABEL, MARKETS } from "@/lib/market/market";
import { useMarket } from "@/lib/market/market-context";
import { SITE_NAME } from "@/lib/site";
import { ThemeToggle } from "./ThemeToggle";

const FIND_LINKS = [
  { href: "/diagnose", label: "Guided diagnostics" },
  { href: "/error-codes", label: "Error-code library" },
  { href: "/brands", label: "Browse by brand" },
];

const TOOLS_LINKS = [
  { href: "/tools", label: "All tools" },
  { href: "/tools/blink-counter", label: "Blink counter" },
  { href: "/tools/quote-check", label: "Quote check" },
  { href: "/fix-or-replace", label: "Fix or replace" },
  { href: "/tools/warranty-rights", label: "Warranty rights" },
  { href: "/tools/model-finder", label: "Model finder" },
  { href: "/my-appliances", label: "My appliances" },
];

// Phase 2 adds the dedicated /emergency route; until then, keep this pillar
// connected to the existing, source-conscious safety guidance rather than a dead link.
const EMERGENCY_HREF = "/how-it-works#safety-title";

function findIsActive(pathname: string): boolean {
  return ["/diagnose", "/error-codes", "/brands"].some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

function toolsIsActive(pathname: string): boolean {
  return ["/tools", "/my-appliances", "/fix-or-replace"].some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

function MarketSelect({ id, market, setMarket, mobile = false }: {
  id: string;
  market: (typeof MARKETS)[number];
  setMarket: (value: (typeof MARKETS)[number]) => void;
  mobile?: boolean;
}) {
  return (
    <label htmlFor={id} className={mobile ? "block text-xs font-semibold text-ink-soft" : "hidden items-center lg:flex"}>
      <span className={mobile ? "" : "sr-only"}>Market for costs and safety</span>
      <select
        id={id}
        aria-label={mobile ? undefined : "Market for costs and safety"}
        value={market}
        onChange={(event) => setMarket(event.target.value as (typeof MARKETS)[number])}
        className={mobile
          ? "mt-1 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink"
          : "h-10 max-w-[8.5rem] rounded-md border border-line bg-canvas px-2 text-xs font-medium text-ink"}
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
export function Header({ trees }: { trees: readonly SearchableItem[] }) {
  const pathname = usePathname();
  const { market, setMarket } = useMarket();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    function onOpenSearch(): void {
      setSearchOpen(true);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpenSearch);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpenSearch);
    };
  }, []);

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

  function openSearch(): void {
    setMenuOpen(false);
    setSearchOpen(true);
  }

  function closeMenu(): void {
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur print:hidden">
      <nav aria-label="Main" className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 rounded-md font-semibold tracking-tight text-ink" aria-label={`${SITE_NAME} home`}>
          <Wrench aria-hidden="true" className="h-5 w-5 text-primary-600" />
          <span className="text-lg">{SITE_NAME}</span>
        </Link>

        <ul className="ml-2 hidden items-center gap-1 lg:flex">
          <li>
            <details className="group relative">
              <summary
                aria-current={findIsActive(pathname) ? "page" : undefined}
                className={`inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-md px-3 text-sm font-medium transition-colors [&::-webkit-details-marker]:hidden ${findIsActive(pathname) ? "bg-primary-50 text-primary-800" : "text-ink-soft hover:bg-canvas-muted hover:text-ink"}`}
              >
                Find a Problem <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="absolute left-0 top-full z-50 mt-2 w-56 rounded-xl border border-line bg-canvas p-2 shadow-lg">
                {FIND_LINKS.map((item) => (
                  <li key={item.href}><Link href={item.href} className="flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-canvas-muted">{item.label}</Link></li>
                ))}
              </ul>
            </details>
          </li>
          <li>
            <Link href="/tools" aria-current={toolsIsActive(pathname) ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition-colors ${toolsIsActive(pathname) ? "bg-primary-50 text-primary-800" : "text-ink-soft hover:bg-canvas-muted hover:text-ink"}`}>
              Tools
            </Link>
          </li>
          <li>
            <Link href={EMERGENCY_HREF} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-pro-800 transition-colors hover:bg-pro-50" aria-label="Emergency safety guidance">
              <ShieldAlert aria-hidden="true" className="h-4 w-4" />Emergency
            </Link>
          </li>
        </ul>

        <div className="ml-auto flex items-center gap-2">
          <MarketSelect id="desktop-market" market={market} setMarket={setMarket} />
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search tools, diagnostics, and error codes"
            aria-haspopup="dialog"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-canvas px-2.5 text-sm text-ink-soft transition-colors hover:border-primary-500 hover:text-ink lg:px-3"
          >
            <Search aria-hidden="true" className="h-5 w-5" />
            <span className="hidden lg:inline">Search</span>
            <kbd className="hidden rounded border border-line bg-canvas-muted px-1.5 py-0.5 font-sans text-[11px] lg:inline-block">Ctrl K</kbd>
          </button>
          <div className="hidden lg:block"><ThemeToggle /></div>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? "mobile-nav" : undefined}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-canvas text-ink-soft hover:border-primary-500 hover:text-ink lg:hidden"
          >
            {menuOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close navigation menu" onClick={closeMenu} className="absolute inset-0 h-full w-full bg-slate-950/50" />
          <aside
            id="mobile-nav"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="animate-dialog-in absolute inset-y-0 right-0 flex h-dvh w-[min(88vw,24rem)] flex-col overflow-y-auto border-l border-line bg-canvas p-4 shadow-2xl sm:p-5"
          >
            <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line pb-3">
              <span className="font-semibold text-ink">Menu</span>
              <button type="button" data-close-menu onClick={closeMenu} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line text-ink hover:bg-canvas-muted" aria-label="Close menu">
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <button type="button" onClick={openSearch} aria-haspopup="dialog" className="mt-4 flex min-h-[52px] items-center gap-3 rounded-xl border border-line bg-canvas-muted px-4 text-left text-ink-soft hover:border-primary-400">
              <Search aria-hidden="true" className="h-5 w-5 text-primary-700" />
              <span className="flex-1 text-sm font-medium">Search guides, codes, and symptoms</span>
              <span aria-hidden="true" className="text-lg">›</span>
            </button>

            <div className="mt-5 grid gap-4 rounded-xl border border-line bg-canvas-muted p-3">
              <MarketSelect id="mobile-market" market={market} setMarket={setMarket} mobile />
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-ink-soft">Appearance</span>
                <ThemeToggle />
              </div>
              <p className="text-xs leading-5 text-ink-soft">Language choices will appear here when localized guidance is available.</p>
            </div>

            <nav aria-label="Menu links" className="mt-5 space-y-5">
              <section aria-labelledby="find-menu-heading">
                <h2 id="find-menu-heading" className="px-2 text-xs font-bold uppercase tracking-wider text-ink-soft">Find a problem</h2>
                <ul className="mt-1 space-y-1">
                  {FIND_LINKS.map((item) => (
                    <li key={item.href}><Link href={item.href} onClick={closeMenu} aria-current={pathname === item.href ? "page" : undefined} className="flex min-h-[48px] items-center rounded-lg px-3 font-medium text-ink hover:bg-canvas-muted">{item.label}</Link></li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="tools-menu-heading">
                <h2 id="tools-menu-heading" className="px-2 text-xs font-bold uppercase tracking-wider text-ink-soft">Tools</h2>
                <ul className="mt-1 grid grid-cols-2 gap-1">
                  {TOOLS_LINKS.map((item) => (
                    <li key={item.href}><Link href={item.href} onClick={closeMenu} aria-current={pathname === item.href ? "page" : undefined} className="flex min-h-[48px] items-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-canvas-muted">{item.label}</Link></li>
                  ))}
                </ul>
              </section>
              <Link href={EMERGENCY_HREF} onClick={closeMenu} className="flex min-h-[52px] items-center gap-2 rounded-xl border border-pro-300 bg-pro-50 px-4 font-semibold text-pro-900 hover:bg-pro-100" aria-label="Emergency safety guidance">
                <ShieldAlert aria-hidden="true" className="h-5 w-5" />Emergency safety guidance
              </Link>
            </nav>
          </aside>
        </div>
      )}

      <SearchDialog trees={trees} open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
