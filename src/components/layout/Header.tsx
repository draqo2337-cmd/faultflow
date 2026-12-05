"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, Wrench, X } from "lucide-react";
import { SearchDialog } from "@/components/search/SearchDialog";
import { OPEN_SEARCH_EVENT } from "@/components/search/SearchTrigger";
import type { SearchableItem } from "@/lib/search/trees";
import { MARKET_CURRENCY_LABEL, MARKET_LABEL, MARKETS } from "@/lib/market/market";
import { useMarket } from "@/lib/market/market-context";
import { SITE_NAME } from "@/lib/site";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/diagnose", label: "Diagnostics" },
  { href: "/brands", label: "Brands" },
  { href: "/error-codes", label: "Error codes" },
  { href: "/tools", label: "Tools" },
  { href: "/fix-or-replace", label: "Fix or replace?" },
  { href: "/how-it-works", label: "How it works" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/tools") {
    return pathname === href || pathname.startsWith(`${href}/`) || pathname === "/my-appliances";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Site header. The search dialog lives here so every page can open
 * it from the header button, a page-level trigger, or Ctrl/⌘+K.
 */
export function Header({ trees }: { trees: readonly SearchableItem[] }) {
  const pathname = usePathname();
  const { market, setMarket } = useMarket();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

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
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur print:hidden">
      <nav aria-label="Main" className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 rounded-md font-semibold tracking-tight text-ink" aria-label={`${SITE_NAME} home`}>
          <Wrench aria-hidden="true" className="h-5 w-5 text-primary-600" />
          <span className="text-lg">{SITE_NAME}</span>
        </Link>

        <ul className="ml-2 hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-[40px] items-center rounded-md px-3 text-sm font-medium transition-colors ${
                    active ? "bg-primary-50 text-primary-800" : "text-ink-soft hover:bg-canvas-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="ml-auto flex items-center gap-2">
          <label className="hidden items-center sm:flex">
            <span className="sr-only">Market for costs and safety</span>
            <select
              aria-label="Market for costs and safety"
              value={market}
              onChange={(event) => setMarket(event.target.value as (typeof MARKETS)[number])}
              className="h-10 max-w-[7.5rem] rounded-md border border-line bg-canvas px-2 text-xs font-medium text-ink"
            >
              {MARKETS.map((item) => <option key={item} value={item}>{item} · {MARKET_CURRENCY_LABEL[item]}</option>)}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search tools, diagnostics, and error codes"
            aria-haspopup="dialog"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-canvas px-2.5 text-sm text-ink-soft transition-colors hover:border-primary-500 hover:text-ink lg:px-3"
          >
            <Search aria-hidden="true" className="h-5 w-5" />
            <span className="hidden lg:inline">Search</span>
            <kbd className="hidden rounded border border-line bg-canvas-muted px-1.5 py-0.5 font-sans text-[11px] lg:inline-block">
              Ctrl K
            </kbd>
          </button>

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-canvas text-ink-soft hover:border-primary-500 hover:text-ink lg:hidden"
          >
            {menuOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div id="mobile-nav" className="border-t border-line bg-canvas lg:hidden">
          <div className="mx-auto w-full max-w-6xl px-4 pt-3">
            <label htmlFor="mobile-market" className="block text-xs font-semibold text-ink-soft">
              Market for costs and safety
              <select
                id="mobile-market"
                value={market}
                onChange={(event) => setMarket(event.target.value as (typeof MARKETS)[number])}
                className="mt-1 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink"
              >
                {MARKETS.map((item) => <option key={item} value={item}>{MARKET_LABEL[item]} · {MARKET_CURRENCY_LABEL[item]}</option>)}
              </select>
            </label>
          </div>
          <ul className="mx-auto w-full max-w-6xl space-y-1 px-4 py-3">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[48px] items-center rounded-md px-3 font-medium ${
                      active ? "bg-primary-50 text-primary-800" : "text-ink hover:bg-canvas-muted"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <SearchDialog trees={trees} open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
