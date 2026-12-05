# Changelog

All notable changes to FaultFlow are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-12-04

The "find and decide" release: visitors can now search the whole site, filter the
diagnostics index, compare repair and replacement costs, and read in dark mode —
with a stronger accessibility, print and SEO foundation underneath.

### Added

- **Site-wide search dialog** (`src/components/search/SearchDialog.tsx`,
  `SearchTrigger.tsx`): command-palette style overlay opened from the header or
  with <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd>. ARIA combobox/listbox pattern,
  arrow/Enter/Escape handling, Tab focus trap, suggested queries, live result
  announcements, an empty state with a "request this tree" link, and body scroll
  locking. The overlay is portalled to `<body>` so the sticky header's
  `backdrop-filter` cannot clip it.
- **Search engine** (`src/lib/search/trees.ts`): normalisation, token scoring
  (title, brand, appliance, error code, symptoms), `searchTrees`, `filterTrees`,
  `listFacets`, `toSearchableTree`, plus a generated index (`src/data/search-index.ts`).
- **Diagnostics finder** (`/diagnose`): instant search with brand, appliance and
  difficulty chips, live result count, `aria-pressed` chips, clear-all control and
  an empty state.
- **Fix-vs-Replace calculator** (`/fix-or-replace`,
  `src/lib/diagnostics/fix-vs-replace.ts`): five-year comparison of repair route
  (quote + age-scaled annual upkeep + credited energy savings) against replacement
  (price + delivery/installation). Repair verdict at ≤80% of replacement, "close
  call" band within 20%, live bars, reasons, assumptions and a reset. Reads
  `?repair=&replace=&currency=` deep links; tree pages prefill the lowest pro cost.
- **Dark mode** (`src/lib/theme.ts`, `ThemeToggle.tsx`): light/dark/system, stored
  under `faultflow:theme`, applied before paint via an inline script, exposed as a
  `menuitemradio` menu. Dark token overrides live in `globals.css`.
- **How it works page** (`/how-it-works`): methodology, badge meanings, safety
  policy, confidence thresholds, privacy, limitations and corrections.
- **Print support:** `PrintButton` on tree pages plus print CSS that resets tokens
  to light, hides chrome and keeps steps together.
- **SEO:** `sitemap.ts`, `robots.ts`, `manifest.ts`, `icon.svg`,
  `opengraph-image.tsx`, canonical/OG/Twitter metadata, and JSON-LD for WebSite,
  WebApplication, BreadcrumbList, Article and FAQPage (`src/lib/seo.ts`).
- **Home page upgrades:** hero search trigger, popular quick links, stats row
  (trees, brands, verified sources, reports-to-unlock), tree cards, calculator
  teaser with worked example, and a trust section linking to the methodology.
- **Tests:** search scoring, calculator model and UI, finder filtering, dialog
  keyboard behaviour and portal placement, header navigation/search shortcut,
  theme store, diagnostic focus management, SEO metadata/JSON-LD, and a version
  sync test (`src/lib/site.ts` ↔ `package.json`). Suite grew from 48 to 101 tests.

### Changed

- `Header` is now a client component with primary navigation, `aria-current`,
  search button and theme menu; the mobile menu closes when a link is chosen.
- `Footer` gained navigation columns, verification/report links and the version.
- Diagnostic engine shows "Step N of about M", focuses each new step heading
  (with `preventScroll` + guarded `scrollIntoView`), and adds a "Start over"
  control. Cards use `scroll-mt` and focusable headings.
- Tree pages gained breadcrumbs, BreadcrumbList/Article/FAQPage JSON-LD, a print
  button and a prefilled calculator link.
- Solid buttons moved to explicit `action` / `safety-action` / `diy-action` tokens
  so white label text keeps AA contrast in both themes.
- Root layout adds `viewport`/`themeColor`, keywords, OG/Twitter metadata,
  `suppressHydrationWarning` and the pre-paint theme script.

### Fixed

- Search dialog backdrop no longer collapses to the header height (portal fix),
  restoring the full-screen overlay, click-outside close and scroll lock.
- `tests/setup.ts` only stubs `matchMedia` in DOM environments and clears
  `localStorage` between tests.

### Documentation

- README rewritten for v0.2.0 (features, routes, scripts, project layout).
- This changelog added.

## [0.1.0] - 2026-12-03

### Added

- Initial release: 3 source-cited diagnostic trees with mandatory safety gates,
  the interactive diagnostic engine, the voting API with privacy-preserving
  dedupe and honest fix-rate thresholds, tree graph validation, security headers
  and the verification checklist.
