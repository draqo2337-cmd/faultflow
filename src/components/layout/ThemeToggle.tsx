"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Check, ChevronDown, Monitor, Moon, Sun } from "lucide-react";
import { changeThemeWithRipple, signalFlowyThemeInteraction } from "@/lib/theme/theme-ripple";
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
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
  const preference = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const chooseTheme = (nextPreference: ThemePreference) => {
    changeThemeWithRipple(nextPreference, "manual");
  };

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent): void {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const selectedIndex = THEME_OPTIONS.findIndex((option) => option.value === preference);
    optionRefs.current[selectedIndex]?.focus();
  }, [open, preference]);

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    const activeIndex = optionRefs.current.findIndex((option) => option === document.activeElement);
    const selectedIndex = THEME_OPTIONS.findIndex((option) => option.value === preference);
    const currentIndex = activeIndex >= 0 ? activeIndex : selectedIndex;
    let targetIndex: number | undefined;

    switch (event.key) {
      case "ArrowDown":
        targetIndex = (currentIndex + 1) % THEME_OPTIONS.length;
        break;
      case "ArrowUp":
        targetIndex = (currentIndex - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length;
        break;
      case "Home":
        targetIndex = 0;
        break;
      case "End":
        targetIndex = THEME_OPTIONS.length - 1;
        break;
      case "Escape":
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      case "Tab":
        window.setTimeout(() => {
          if (!containerRef.current?.contains(document.activeElement)) setOpen(false);
        }, 0);
        return;
      default:
        return;
    }

    if (targetIndex === undefined) return;
    event.preventDefault();
    optionRefs.current[targetIndex]?.focus();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        data-flowy-theme-toggle="true"
        onClick={() => {
          signalFlowyThemeInteraction();
          setOpen((value) => !value);
        }}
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
          onKeyDown={handleMenuKeyDown}
          className="absolute end-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-lg border border-line bg-canvas p-1 shadow-lg"
        >
          {THEME_OPTIONS.map((option, index) => {
            const Icon = OPTION_ICONS[option.value];
            const selected = preference === option.value;
            return (
              <button
                key={option.value}
                ref={(element) => { optionRefs.current[index] = element; }}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => {
                  chooseTheme(option.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className="flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 text-start text-sm text-ink hover:bg-canvas-muted"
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
