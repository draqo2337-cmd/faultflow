"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock3, Search, X } from "lucide-react";
import { ZeroResultPaths } from "@/components/search/ZeroResultPaths";
import { searchTrees, type SearchableItem } from "@/lib/search/trees";
import { useI18n } from "@/lib/i18n/i18n-context";
import { getSourceCoverageAccessibleLabel, getSourceCoverageLabel, SOURCE_COVERAGE_EXPLANATION } from "@/lib/diagnostics/provenance";
import { lockSearchDialog } from "@/components/search/search-dialog-lock";

interface SearchDialogProps {
  trees: readonly SearchableItem[];
  open: boolean;
  onClose: () => void;
  restoreFocus?: boolean;
}

const SUGGESTED_QUERIES = ["E18", "F21", "E15", "Not draining", "Midea"];

/**
 * Site-wide utility, diagnostic, and error-code search.
 *
 * Implements the ARIA combobox/listbox pattern: the input keeps focus, arrow
 * keys move `aria-activedescendant`, Enter opens the active result, Escape
 * closes, and Tab is trapped inside the dialog. Mounting only while open
 * resets the query naturally. The overlay is portalled to `<body>` so the
 * sticky header's `backdrop-filter` cannot become its containing block.
 */
export function SearchDialog({ trees, open, onClose, restoreFocus = true }: SearchDialogProps) {
  if (!open) return null;
  return <SearchDialogContent trees={trees} onClose={onClose} restoreFocus={restoreFocus} />;
}

function SearchDialogContent({ trees, onClose, restoreFocus }: Omit<SearchDialogProps, "open">) {
  const router = useRouter();
  const { t } = useI18n();
  const dialogId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const results = useMemo(() => searchTrees(trees, query).slice(0, 8), [trees, query]);
  const listId = `${dialogId}-listbox`;
  const optionId = (index: number) => `${dialogId}-option-${index}`;

  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const unlock = lockSearchDialog(overlayRef.current);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => {
      window.clearTimeout(timer);
      unlock();
      if (restoreFocus) previousFocusRef.current?.focus?.();
    };
  }, [restoreFocus]);

  const go = useCallback(
    (tree: SearchableItem) => {
      onClose();
      router.push(tree.href);
    },
    [onClose, router],
  );

  function moveActive(delta: number): void {
    if (results.length === 0) return;
    const next = (activeIndex + delta + results.length) % results.length;
    setActiveIndex(next);
    document.getElementById(optionId(next))?.scrollIntoView?.({ block: "nearest" });
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === "Enter") {
      const tree = results[activeIndex];
      if (tree) {
        event.preventDefault();
        go(tree);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  function onPanelKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
      'button:not([tabindex="-1"]), [href], input:not([tabindex="-1"])',
    );
    if (!focusable || focusable.length === 0) return;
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

  const overlay = (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 pt-[8vh] backdrop-blur-sm sm:pt-[12vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${dialogId}-title`}
        onKeyDown={onPanelKeyDown}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-canvas shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-primary-600" />
          <h2 id={`${dialogId}-title`} className="sr-only">
            {t("search.title")}
          </h2>
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results[activeIndex] ? optionId(activeIndex) : undefined}
            aria-label={t("search.aria")}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onInputKeyDown}
            placeholder={t("search.placeholder")}
            autoComplete="off"
            spellCheck={false}
            className="min-h-[60px] w-full bg-transparent text-base text-ink placeholder:text-ink-soft focus-visible:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t("search.close")}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-canvas-muted hover:text-ink active:scale-95 motion-reduce:transform-none"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {!query && (
          <div className="border-b border-line px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{t("search.try")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTED_QUERIES.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setQuery(suggestion);
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  className="rounded-full border border-line px-3 py-1.5 text-sm text-ink transition-colors hover:border-primary-500 hover:bg-primary-50 active:scale-[0.98] motion-reduce:transform-none"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        <p role="status" aria-live="polite" className="px-4 pt-3 text-xs text-ink-soft">
          {results.length} {results.length === 1 ? t("search.result") : t("search.results")}
        </p>

        {results.length > 0 ? (
            <ul id={listId} role="listbox" aria-label={`${t("search.title")}: ${t("search.results")}`} className="search-results-scrollbar max-h-[46vh] space-y-1 overflow-y-auto p-2">
            {results.map((tree, index) => (
              <li key={tree.id}>
                <button
                  id={optionId(index)}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  tabIndex={-1}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => go(tree)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-start ${
                    index === activeIndex ? "bg-primary-50" : "hover:bg-canvas-muted"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                      <span>
                        {tree.kind === "tool"
                          ? "Tool · FaultFlow"
                          : tree.kind === "brand"
                            ? `Brand hub · ${tree.brandLabel}`
                            : `${tree.kind === "error-code" ? "Error code" : "Diagnostic"} · ${tree.brandLabel} · ${tree.applianceLabel}`}
                      </span>
                      {"errorCode" in tree && tree.errorCode && (
                        <span className="rounded-full bg-primary-100 px-2 py-0.5 font-semibold text-primary-800">
                          {tree.errorCode}
                        </span>
                      )}
                      {"estimatedTimeMinutes" in tree && tree.estimatedTimeMinutes > 0 && <span className="inline-flex items-center gap-1">
                        <Clock3 aria-hidden="true" className="h-3.5 w-3.5" />
                        {tree.estimatedTimeMinutes} min
                      </span>}
                    </span>
                    <span className="mt-1 block truncate font-medium text-ink">{tree.title}</span>
                    {"applianceLabel" in tree && tree.sourceCount !== undefined && (
                      <span
                        className="mt-1 block text-xs text-ink-soft"
                        title={SOURCE_COVERAGE_EXPLANATION}
                        aria-label={getSourceCoverageAccessibleLabel({ checked: tree.checkedSourceCount ?? 0, total: tree.sourceCount })}
                      >
                        {getSourceCoverageLabel({ checked: tree.checkedSourceCount ?? 0, total: tree.sourceCount })}
                      </span>
                    )}
                  </span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600 rtl:rotate-180" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-4 py-8 text-center">
            <p className="text-ink">{t("search.noResults")} “{query}”</p>
            <p className="mt-2 text-sm text-ink-soft">
              Try a tool name, model number, brand, symptom, or common code alias. Only published brand hubs, sourced codes, and diagnostic trees are listed.
            </p>
            <ZeroResultPaths />
          </div>
        )}

        <div className="flex items-center justify-between gap-4 border-t border-line bg-canvas-muted px-4 py-2.5 text-xs text-ink-soft">
          <span className="hidden sm:inline">↑ ↓ to navigate · Enter to open · Esc to close</span>
          <span className="sm:hidden">{t("search.openOnTap")}</span>
          <span className="font-medium">{trees.length} searchable records</span>
        </div>
      </div>
    </div>
  );

  return typeof document === "undefined" ? null : createPortal(overlay, document.body);
}
