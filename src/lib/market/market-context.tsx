"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Market } from "./market";
import { isMarket } from "./market";

export const MARKET_STORAGE_KEY = "faultflow:market:v1";

interface MarketContextValue {
  market: Market;
  marketReady: boolean;
  /** Increments for explicit in-page or cross-tab selections, not initial stored-state hydration. */
  marketVersion: number;
  setMarket: (market: Market) => void;
}

const DEFAULT_VALUE: MarketContextValue = {
  market: "US",
  marketReady: true,
  marketVersion: 0,
  setMarket: () => undefined,
};

const MarketContext = createContext<MarketContextValue>(DEFAULT_VALUE);

function readStoredMarket(): Market {
  try {
    const stored = window.localStorage.getItem(MARKET_STORAGE_KEY);
    return isMarket(stored) ? stored : "US";
  } catch {
    return "US";
  }
}

export function MarketProvider({ children }: { children: ReactNode }) {
  const [market, setMarketState] = useState<Market>("US");
  const [marketReady, setMarketReady] = useState(false);
  const [marketVersion, setMarketVersion] = useState(0);
  const currentMarket = useRef<Market>("US");

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const storedMarket = readStoredMarket();
      currentMarket.current = storedMarket;
      setMarketState(storedMarket);
      setMarketReady(true);
    });

    function syncFromAnotherTab(event: StorageEvent): void {
      if (event.key !== MARKET_STORAGE_KEY && event.key !== null) return;
      const storedMarket = readStoredMarket();
      if (currentMarket.current === storedMarket) return;
      currentMarket.current = storedMarket;
      setMarketState(storedMarket);
      setMarketVersion((version) => version + 1);
    }
    window.addEventListener("storage", syncFromAnotherTab);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", syncFromAnotherTab);
    };
  }, []);

  const setMarket = useCallback((next: Market) => {
    if (currentMarket.current === next) return;
    currentMarket.current = next;
    setMarketState(next);
    setMarketVersion((version) => version + 1);
    try {
      window.localStorage.setItem(MARKET_STORAGE_KEY, next);
    } catch {
      // Keep the choice for this session if browser storage is unavailable.
    }
  }, []);

  return (
    <MarketContext.Provider value={{ market, marketReady, marketVersion, setMarket }}>
      {children}
    </MarketContext.Provider>
  );
}

export function useMarket(): MarketContextValue {
  return useContext(MarketContext);
}
