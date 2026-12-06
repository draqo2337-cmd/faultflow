"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown, Monitor, Moon, Sun } from "lucide-react";
import { useFlowyOptional } from "@/components/mascot/FlowyProvider";
import {
  getSystemPrefersDark,
  getThemeServerSnapshot,
  getThemeSnapshot,
  resolveTheme,
  setThemePreference,
  subscribeToTheme,
  THEME_OPTIONS,
  type ThemePreference,
} from "@/lib/theme";

const OPTION_ICONS: Record<ThemePreference, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

/**
 * Light / dark / system picker. The trigger icon is chosen purely by CSS from
 * `<html data-theme>`, which the pre-paint script sets — so the icon is always
 * correct before hydration and never causes a mismatch.
 */
export function ThemeToggle() {
  const flowy = useFlowyOptional();
  const preference = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const chooseTheme = (nextPreference: ThemePreference) => {
    const currentResolved = document.documentElement.getAttribute("data-theme");
    const nextResolved = resolveTheme(nextPreference, getSystemPrefersDark());
    const applyTheme = () => setThemePreference(nextPreference);
    if (currentResolved === "light" && nextResolved === "dark" && flowy) {
      flowy.triggerDarkModeReveal(applyTheme);
    } else {
      flowy?.cancelDarkModeReveal();
      applyTheme();
    }
  };

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent): void {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Colour theme: ${preference}. Change theme`}
        className="inline-flex h-10 items-center gap-1 rounded-md border border-line bg-canvas px-2.5 text-ink-soft transition-colors hover:border-primary-500 hover:text-primary-700"
      >
        <Sun aria-hidden="true" className="theme-icon-light h-5 w-5" />
        <Moon aria-hidden="true" className="theme-icon-dark h-5 w-5" />
        <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Colour theme"
          className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-lg border border-line bg-canvas p-1 shadow-lg"
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = OPTION_ICONS[option.value];
            const selected = preference === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  chooseTheme(option.value);
                  setOpen(false);
                }}
                className="flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 text-left text-sm text-ink hover:bg-canvas-muted"
              >
                <Icon aria-hidden="true" className="h-4 w-4 text-ink-soft" />
                <span className="flex-1">{option.label}</span>
                {selected && <Check aria-hidden="true" className="h-4 w-4 text-primary-700" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
