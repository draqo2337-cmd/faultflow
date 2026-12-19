# Changelog

All notable changes to FaultFlow are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.9.3] - 2026-12-18

This targeted interface refactor improves navigation, search, provenance clarity,
and responsive behavior while preserving diagnostic and safety behavior.

### Changed

- Close the desktop Find menu on outside click, Escape, and route navigation.
  The Ctrl+K search loading shell now matches the modal interaction model, locks
  background interaction, manages focus, compensates for the scrollbar, and sits
  above Flowy and other overlays.
- Resolve stored or system theme preference before first paint; keep empty/short
  symptom queries disabled and provide a clear minimum-length hint.
- Replace binary source labels with checked/total counts derived only from
  existing verification metadata; do not infer verification status for code
  citations that do not carry that field.
- Replace the duplicated 30-brand row on `/diagnose` with a direct brand-directory
  link, remove only the duplicate Bosch E18 sidebar prerequisites, and refine
  tool, emergency-hazard, washer, and dryer icons.
- Compact the privacy notice, clarify “Free; no on-page ads” in all ten locales,
  standardize the English theme control to US spelling, and refine Flowy's
  collision-aware dock and interactive states.
- Preserve all diagnostic outcomes, trees, brands, codes, citations, safety gates,
  Google Ads consent/CSP, RTL locale behavior, PWA, SQLite configuration, and
  `railway.json`. No dependencies were added.

### Verification

- All 30 trees validated; 623 tests across 83 files passed; lint, typecheck, and
  production build passed (715 pages generated).
- Chromium smoke checks passed for desktop and 375px layouts, cold light/dark
  theme, Arabic RTL, Flowy, navigation, modal search, empty-query handling, and
  print output.

## [0.9.2] - 2026-12-18

This visual redesign makes FaultFlow's catalog and tools easier to scan while
keeping the existing safety, sourcing, localization, and privacy behavior.

### Changed

- Reworked the homepage around a direct appliance index, a clear search entry,
  real catalog counts, and a separate path to Emergency Mode.
- Replaced repeated tool and diagnostic result cards with compact, readable lists;
  restyled code guides to foreground model applicability, safe checks, and sources.
- Added Bricolage Grotesque for display headings, made the shared header solid,
  and completed keyboard navigation for the logically aligned theme menu.
- Deferred Flowy's first-visit bubble on the homepage so it cannot cover the
  introduction; it remains available on a quieter route. Mirrored diagnostic
  breadcrumbs and catalog pagination arrows for RTL readers.
- Kept diagnostic trees, code search and pagination, source links, consent-gated
  ads measurement, ten locales, reduced-motion support, and Flowy's emergency
  exclusion intact.

## [0.9.1] - 2026-12-10

This update reduces work on key mobile routes and adds optional, consent-gated
Google Ads measurement with parameter-free conversion events.

### Added

- Added a configurable `NEXT_PUBLIC_GOOGLE_ADS_ID`; when unset or empty, the
  Google Ads module is a no-op. The tag loads with `afterInteractive` only after
  explicit optional-measurement consent.
- Added deduplicated `diagnostic_tree_completed`, `quote_check_submitted`,
  `error_code_viewed`, `blink_counter_used`, and `emergency_guide_opened` events.
  Event payloads contain only the approved event name, and events are suppressed
  on `/contact`.
- Added persistent privacy-settings access, explicit allow/reject controls,
  consent revocation, localized labels in all ten supported languages, and
  updated privacy-policy disclosures.

### Changed

- Reduced client data passed to the `/error-codes` route and deferred the
  non-critical search, Flowy playground, and Quote Shield code catalog until
  needed; retained cited guides, SEO output, and interactive behavior.
- Removed the legacy automatic pageview script so optional measurement does not
  send current-page URLs or unapproved pageview events.
- Added only explicit Google Tag/Ads origins to the required CSP directives,
  preserved same-origin frames, and removed the development `unsafe-eval` source.

## [0.9.0] - 2026-12-06

The Flowy Alive Engine release adds a glossy articulated companion with more
expressive reactions, careful theme choreography, and lower-interruption mobile
and accessibility behavior while preserving the v0.8.0 catalog and tools.

### Added

- A 2.5D articulated inline-SVG Flowy rig with independent limbs and facial
  features, drag/toss physics, grumpy-to-forgiven head-pat behavior, thinking
  and idle poses, pointer tracking, and desktop mini-fridge/ladder skits.
- Toggle-origin 450ms circular theme ripples, native View Transitions with a
  radial fallback, and a 4-second once-per-session auto-dark skit with a
  persistent "Don't touch the site theme" opt-out.
- Fast-scroll jetpack takeoff and landing, a localized drawer drag/pat hint,
  56px mobile touch targets, and localized Phase 5 Flowy copy in all ten locales.

### Changed

- Removed the previous dark-mode flashlight overlay; the flashlight remains an
  offline PWA companion only. Flowy's autonomous speech is no longer exposed as
  a live region, avoiding screen-reader announcements during decorative skits.
- Mobile collision avoidance now measures the launcher together with its speech
  and offline badges. Reduced-motion users remain docked without physics, skits,
  fast-scroll flight, or theme ripple animation.

## [0.8.0] - 2026-12-06

The Flowy release adds a lightweight, multilingual repair companion while
preserving FaultFlow's source-constrained guidance, diagnostic catalog, and
production data configuration.

### Added

- Flowy, a friendly inline-SVG repair robot with CSS-only idle skits, a once-per-session welcome, a 45-second sleepy mode, route-arrival effects, a five-tap dizzy gag, and contextual tool reactions.
- A fast Light-to-Dark flashlight reveal, offline PWA flashlight badge, and a source-constrained helper drawer with route-aware actions, local triage results, and validated unfinished-diagnosis resume.
- A localized branded 404 page, persistent minimize/wake control, compact mobile dock with obstruction-aware positioning, and keyboard/focus support.
- A 46-key Flowy message namespace in all ten supported locales, including Arabic/Persian RTL placement and localized drawer, triage, action, status, and recovery copy.

### Changed

- Corrected the resume action to use a theme-invariant accessible color pair; polished 48px mobile controls, safe-area spacing, RTL docking, and responsive collision handling.
- Kept Flowy fully hidden on `/emergency`, pointer-transparent except for explicit controls, reduced-motion-aware, and independent of paid/external assistant APIs or heavy animation libraries.

### Verification and guardrails

- `npm run validate:trees` — all 30 trees passed; `npm test` — 528 tests passed across 74 files; `npm run lint` and `npm run typecheck` passed.
- `npm run build` — passed with 715 prerendered route and image outputs. Local smoke checks passed for the homepage, diagnostics, a tree, a code guide, Emergency Mode, manifest, sitemap, robots, a valid vote-statistics read, and branded 404; CSP and frame-protection headers were present.
- The build/smoke database was disposable under `/tmp`; production `/data/prod.db`, SQLite configuration, Railway settings, safety hard-stops, and existing catalog/tools were left unchanged. No error codes, reviews, votes, sources, or recalls were fabricated.

## [0.7.0] - 2026-12-06

The global UX and trust release adds safer first-response guidance, useful
on-device tools, source-constrained discovery, and a 10-language offline-ready
experience while preserving the existing catalog and SQLite deployment.

### Added

- A mobile-first visual refresh, calm market-aware Emergency Mode, and a
  deterministic symptom helper that returns only existing cited routes and
  abstains when the catalog cannot support a match.
- An on-device camera blink counter with cleanup/manual fallback, and Quote
  Shield with cited code context, itemized quote review, and a polite script.
- Printable local QR appliance labels, an additive SQLite repair-cost report
  API with privacy-preserving aggregation, and market-specific official recall
  search portals that do not imply a recall finding.
- Modular English, Spanish, French, German, Dutch, Finnish, Simplified Chinese,
  Arabic, Persian, and Turkish dictionaries; Arabic/Persian RTL; persistent
  language selection; and an offline PWA with a safe network-first worker.
- Search, sitemap, canonical, Open Graph, and Twitter coverage for Emergency
  Mode and the source-constrained helper, including dedicated social images.

### Changed

- Consolidated 17 source-identical catalog groups from 453 to 400 canonical
  entries while retaining searchable aliases and legacy routes.
- Preserved English manufacturer wording and cited technical instructions, with
  a translated-language notice rather than machine-translating safety-critical
  diagnostic content.
- Bumped `package.json`, `package-lock.json`, and `SITE_VERSION` to `0.7.0`;
  refreshed the README release summary and verification counts.

### Verification and guardrails

- `npm run validate:trees` — all 30 trees passed; `npm test` — 455 tests passed
  across 64 files; `npm run lint` and `npm run typecheck` passed.
- `npm run build` — passed with 715 prerendered route and image outputs. Local
  HTTP smoke checks returned 200 for the homepage, featured routes, sitemap,
  and manifest; canonical, Open Graph, and Twitter tags were checked. The smoke
  server used an isolated temporary SQLite database.
- Existing 30 trees, 30 brands, legal/contact and voting APIs, persistent
  SQLite configuration, `railway.json`, security headers, and strict safety
  hard-stops remain intact. No paid external APIs or fabricated reviews,
  recalls, or verification claims were added.

## [0.6.0] - 2026-12-05

The catalog-discovery release adds a cautious model-number finder, stronger
brand/symptom search, and complete route metadata for the expanded catalog.

### Added

- **Model Finder** (`/tools/model-finder`) with sourced rating-plate locations
  for the supported washer examples, cautious prefix hints, related catalog
  links, and a validated non-saving prefill into the local appliance passport.
- Global search results for all 30 brand hubs, plus symptom synonyms,
  punctuation/case-tolerant code matching, and guided routes after zero results.
- A dedicated Model Finder Open Graph image and route-specific canonical,
  Open Graph, and Twitter metadata for the new tool; expanded the public sitemap
  to include all tools, all catalog hubs/guides, and public information pages.

### Changed

- Unknown brand and error-code detail routes are marked `noindex`; category
  coverage metrics now count categories with actual catalog or tree coverage.
- My Appliances query prefill resolves inside a Suspense boundary, preserving
  the static page shell without saving any query-provided data automatically.
- Bumped `package.json`, `package-lock.json`, and `SITE_VERSION` to `0.6.0`;
  synchronized README release status and verification notes.

### Verification and guardrails

- `npm run validate:trees` — all 30 trees passed; `npm test` — 345 tests passed
  across 50 files; `npm run lint` and `npm run typecheck` passed.
- `npm run build` — passed with 710 prerendered route and image outputs.
- Existing Prisma schema/migrations, SQLite `/data/prod.db` persistence,
  `railway.json`, security headers, contact/voting APIs, and safety hard-stops
  are preserved. No codes, manufacturer links, human reviews, or review dates
  were fabricated.

## [0.5.0] - 2026-12-05

The audit-remediation release improves content integrity, regional guidance,
catalog usability, error-code discovery, and resilient, accessible page behavior.

### Added

- A shared site-metrics source and clearer evidence/review language; source-aware
  model-scope notes, tree estimates, and safer homeowner-first checks.
- US/UK/EU market preferences, expanded quote-check coverage, a standalone energy
  estimator, and practical parts/tools plus copyable technician briefs.
- Accessible About, Contact, Privacy Policy, and Terms pages with a local-data
  notice and a validated, rate-limited contact form.
- Per-route Open Graph/Twitter metadata and generated social images for catalogs,
  diagnostic hubs/trees, tools, and individual error-code pages.
- Production security headers and branded route/global recovery boundaries.

### Changed

- Consolidated source-supported code aliases, normalized labels/paths, and added
  complete catalog sorting and interactive-tree filters while preserving legacy URLs.
- Added unique code-page descriptions, canonicals, brand/sibling links, and HowTo
  data that matches visible safe checks; no unsupported modification date is claimed.
- Removed obsolete keywords metadata; restored visible focus rings in search and
  increased the search-dialog close target to 44×44 CSS pixels.
- Added sanitized failure coverage for vote statistics, contact persistence, and
  client-side network errors; existing `/api/votes` behavior remains unchanged.
- Bumped `package.json`, `package-lock.json`, and `SITE_VERSION` to `0.5.0` and
  synchronized the README and release notes.

### Verification and guardrails

- `npm run validate:trees` — all 15 trees passed; `npm test` — 257 tests passed
  across 40 files; `npm run lint` and `npm run typecheck` passed.
- `npm run build` — passed and generated 482 static-page outputs, including the
  new social-image routes.
- Existing Railway configuration and Prisma/SQLite persistence at
  `/data/prod.db` are preserved. No human sign-offs, review dates, or community
  vote counts were fabricated.

## [0.4.0] - 2026-12-05

The homeowner utilities release adds five focused, zero-backend-cost tools and a
single hub to make them easy to find, while preserving the catalog, diagnostic,
voting, calculator, SQLite, and Railway behavior from earlier releases.

### Added

- **Tools hub** (`/tools`) with cards for all five new tools and the existing
  fix-or-replace calculator.
- **Appliance LED blink-code counter** (`/tools/blink-counter`) for counting
  repeating indicator patterns and checking only curated, source-verified matches.
- **Warranty rights and claim-email helper** (`/tools/warranty-rights`) with
  regional general guidance, copy-ready correspondence, and a non-legal-advice
  disclaimer.
- **Repair quote reality check** (`/tools/quote-check`) with region/provider-scoped
  guide ranges, explicit unsupported-benchmark states, technician questions, and
  a non-alarmist estimate disclaimer.
- **My home appliances passport** (`/my-appliances`), stored locally in the
  browser, with maintenance reminders and JSON import/export backups.
- **Hidden Energy Waste estimator** on `/fix-or-replace#energy-waste`, including
  editable usage and electricity rate, scenario-based kWh/cost estimates, and a
  handoff into the existing calculator.
- Search, navigation, sitemap, route, and hub tests for the v0.4.0 tools.

### Changed

- Added a **Tools** link to the main navigation; the responsive menu remains
  available through tablet widths to avoid squeezing the expanded navigation.
- Expanded Ctrl+K results to include the tools hub, each new tool, the estimator
  deep link, and the existing fix-or-replace calculator.
- Bumped the package and shared site version to `0.4.0`; updated README feature,
  route, and verification documentation.

### Guardrails and verification

- New tools use static data and client-side calculations; no paid API or new
  backend was introduced. Existing Prisma/SQLite, `/api/votes`, and
  `railway.json` configuration are preserved.
- Warranty guidance initializes its current-date snapshot only after the first
  form interaction, keeping static prerender deterministic; a server-render
  regression test covers the neutral initial state.
- Final verification on 2026-12-05: `npm run validate:trees` — all 15 trees
  passed; `npm test` — 201 tests passed across 28 files; `npm run lint` — passed;
  `npm run typecheck` — passed; `npm run build` — passed and generated all 440
  prerendered pages. `git diff --check` — passed.

## [0.3.0] - 2026-12-05

The catalog expansion release adds a source-cited global code directory and 12
new interactive diagnostic trees while retaining the v0.2.0 diagnostic, voting,
calculator, theme, and deployment behavior.

### Added

- **Eight appliance categories and 24 code-bearing brands** across American,
  Chinese, Korean, and European regions. The modular category JSON files contain
  **339 source-cited error-code entries**: 117 washers, 29 dishwashers, 20
  refrigerators, 34 dryers, 42 ovens/ranges, 16 microwaves, 59 air conditioners,
  and 22 small-appliance entries.
- **Model-scope evidence:** 57 entries include one or more model identifiers or
  series explicitly named by their cited source (145 mentions across 27 unique
  names). Entries without such evidence have empty model lists or explicit
  uncertainty notes; source-family scope is not presented as an exact model list.
- **Brand directory and hubs:** `/brands` groups all directory brands by region;
  `/diagnose/[brand]` shows each brand's available code entries and trees.
- **Error-code directory and SEO guides:** `/error-codes` provides instant
  search/filtering by brand, appliance, region and severity with pagination;
  `/error-codes/[brand]/[code]` provides a dedicated source, model-scope,
  severity, likely-cause and safety-check page for each unique entry.
- **Expanded command-palette search:** all error-code entries are indexed with
  source-listed aliases, model identifiers and symptom text.
- **12 source-cited, safety-gated trees** (15 total): Samsung washer 4C/4E and
  5E/SE; Whirlpool washer F21; Maytag washer F5 E2; Haier washer E2; Midea washer
  E10/E30; Hisense refrigerator not cooling; LG refrigerator Er IF; Samsung dryer
  HE; Bosch dishwasher E15; GE dishwasher not starting; and Gree/Midea mini-split
  E1/E6.
- **Catalog integrity, search and route tests**, plus per-record source, enum,
  content, severity, safety-note, alias and unique-page-path checks.

### Changed

- Updated global navigation and the diagnose finder for the expanded catalog;
  added category and brand links, regional counts, sitemap coverage, and canonical
  metadata for directory, brand-hub and code-guide pages.
- Bumped the package and shared site version to `0.3.0`; updated README feature
  and data-layout documentation.

### Evidence notes

- Code meanings and checks remain bounded by each cited source. Model-series
  applicability is not inferred when the source does not list models. A few
  entries intentionally preserve ambiguous, generic, regional or model-family
  scoped source language rather than resolving it by guesswork.
- All new trees pass the existing graph validator, including its mandatory
  safety-gate checks.
- Release checks pass: `npm run validate:trees` (15 trees), `npm test`
  (126/126 tests across 18 files), `npm run lint`, `npm run typecheck`, and
  `npm run build`.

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
