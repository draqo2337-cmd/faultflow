# FaultFlow

Mobile-first, interactive **Yes/No troubleshooting** for home appliances, with mandatory safety gates, source-verified diagnostic trees, honest community fix-rate telemetry, and a **Fix-vs-Replace cost calculator**.

Built with **Next.js 16 (App Router, Cache Components) · TypeScript (strict) · Tailwind CSS 4 · Prisma + SQLite · Zod · Vitest + Testing Library**.

> **Project status:** v0.9.3. FaultFlow includes eight appliance categories, 30 listed brands, 400 canonical source-cited error-code guides (with reviewed aliases preserved), and 30 interactive diagnostic trees. Flowy is a glossy, articulated inline-SVG companion with ref-driven drag/toss physics, grumpy-to-forgiven head pats, a contextual source-constrained drawer, and resumable diagnosis. Theme changes use toggle-origin circular ripples with a once-per-session auto-dark skit and persistent opt-out; the compact 56px mobile dock is collision-aware, and decorative speech does not spam screen readers. Emergency Mode remains distraction-free; Flowy is hidden there. The mobile-first site also includes a source-constrained symptom helper, on-device Blink Counter, Quote Shield, printable appliance QR labels, privacy-conscious cost reports, official recall-search links, and an offline-ready PWA. Ten languages are supported (`en`, `es`, `fr`, `de`, `nl`, `fi`, `zh`, `ar`, `fa`, `tr`), with Arabic/Persian RTL; cited manufacturer wording remains unchanged. Existing market preferences, safety-gated Pro handoffs, legal/contact pages, voting behavior, and SQLite persistence remain intact. Diagnostic content remains `needs_review` pending human sign-off — see `VERIFICATION_TODO.md`. **No human sign-offs, review dates, recalls, or community vote counts are fabricated.** Google Ads events remain consent-gated, parameter-free, and suppressed on `/contact`; consent is denied by default and can be revoked from persistent privacy settings. See `CHANGELOG.md` for release notes.

## v0.9.3 interface refactor

The v0.9.3 pass tightens header dismissal rules, makes the Ctrl+K fallback and loaded search share a modal interaction contract, and initializes light/dark themes before first paint. Verification labels now show checked/total source counts only where those data exist; the duplicate brand-chip row becomes a single directory link, and only duplicate Bosch E18 sidebar checklist text was removed. Privacy wording, tool and hazard icons, and small-screen interaction states were refined without changing diagnostic logic, safety gates, source meaning, consent behavior, or URLs.

## v0.9.2 interface update

The v0.9.2 redesign uses a direct appliance index on the homepage, quieter tool and diagnostic lists, and code guides that foreground model scope, safe checks, and manufacturer evidence. Bricolage Grotesque supplies display headings, while the shared header is now solid and menu/progress alignment follows RTL direction. Existing routes, safety gates, ten-language support, reduced-motion behavior, ad consent controls, and Flowy's Emergency Mode exclusion remain in place.

## Implemented so far

- **3 source-cited seed diagnostic trees** (Bosch washer E18, LG washer UE/uE, Whirlpool dishwasher not draining), each with mandatory safety gates, certainty labels (`confirmed_fault` / `possible_cause`), cost estimates, and pro hard-stops.
- **Catalog expansion:** 400 canonical source-cited code entries across washers, dishwashers, refrigerators, dryers, ovens/ranges, microwaves, air conditioners/mini-splits, and small appliances. Source-listed aliases and legacy paths remain resolvable. The directory lists 30 brands; actual code/tree coverage varies by brand. Model-series applicability is stated only when the cited source names it; other entries explain their source scope and uncertainty.
- **Catalog routes:** `/brands` lists brands by region; `/diagnose/[brand]` groups each brand's codes and diagnostic trees; `/error-codes` filters by code, brand, model, symptom, category, region, and severity; `/error-codes/[brand]/[code]` provides a source-cited guide with safe checks, scope notes, and a repair-or-replace link.
- **Catalog search and SEO:** Ctrl+K indexes all brand hubs, trees, tools, Emergency Mode, the source-constrained helper, and code entries with cited aliases, model names, and symptom matches. Brand hubs, diagnostic trees, code guides, and featured helper routes have page-specific canonicals and Open Graph/Twitter cards backed by generated social images; the sitemap includes every canonical guide.
- **30 safety-gated diagnostic trees** (15 retained from earlier releases plus 15 catalog-expansion trees). Each tree remains validated against the existing graph and safety-gate rules.
- **Interactive engine:** one focused step per screen with a visible "Step N of about M" progress line, clickable breadcrumb backtracking, reset/start-over, ARIA-live announcements, focus moved to each new step heading, and safety gates enforced in both the UI and the handler.
- **Site-wide search:** a command-palette style dialog (header button or <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd>) with fuzzy scoring over tools, brand hubs, titles, codes, aliases, and homeowner symptom phrases; ARIA combobox/listbox semantics, keyboard navigation, a focus trap, suggestions, and guided paths when no result matches.
- **Diagnostics finder** on `/diagnose`: instant text filtering plus brand, appliance and difficulty chips with live result counts and `aria-pressed` states.
- **Fix-vs-Replace calculator** (`/fix-or-replace`): five-year cost comparison from a repair quote, replacement price, installation, age, expected life and optional energy savings, with a verdict, bar comparison, assumptions and a "how the estimate works" disclosure. Tree pages pass brand/code context without assuming prices; the estimator can apply its scenario to the comparison.
- **Free homeowner tools** (`/tools`): source-constrained symptom helper (`/tools/triage-helper`), model-number/rating-plate finder (`/tools/model-finder`), blink-code counter (`/tools/blink-counter`), regional warranty guidance (`/tools/warranty-rights`), Quote Shield (`/tools/quote-check`), energy estimator (`/tools/energy-waste`), and a local appliance passport (`/my-appliances`) with maintenance reminders, printable QR labels, and JSON import/export. Quote Shield includes an optional anonymous repair-cost report; `/emergency` provides non-invasive first-response guidance. Tool and emergency routes are indexed in Ctrl+K and the sitemap.
- **Dark mode:** light/dark/system theme with a pre-paint inline script (no flash), persisted in `localStorage`, exposed through an accessible menu (`menuitemradio`) in the header.
- **How it works** (`/how-it-works`): methodology, badge meanings, safety policy, confidence thresholds (15/30/100 reports), privacy, limitations and corrections.
- **Trust and feedback:** `/about`, `/contact`, `/privacy-policy`, and `/terms`, plus a dismissible local-data notice and a rate-limited contact form for content issues, model/code requests, and general feedback.
- **Print-friendly trees:** a print stylesheet plus a "Print guide" button that forces light tokens for paper.
- **Graph validator** (`npm run validate:trees`): broken links, orphans, cycles, dead ends, missing sources, invalid dates/costs, and — fail-safe — any instruction-carrying node reachable without a preceding safety gate.
- **Voting API** `GET/POST /api/votes`: Zod strict validation, same-origin checks, sliding-window rate limiting, cookie/network dedupe (HTTP 409), honeypot + optional Cloudflare Turnstile, transactional vote + aggregate writes.
- **Honest statistics:** fix-rate percentages stay hidden below **15 real reports**; Low/Moderate/High confidence bands at 15/30/100; automatic editorial-review flag when >50% of ≥15 reports say "still broken".
- **SEO & metadata:** canonical URLs, unique route-level Open Graph/Twitter cards and generated images, JSON-LD (WebSite, WebApplication, BreadcrumbList, Article, FAQPage, HowTo where visible steps support it), `sitemap.xml`, `robots.txt`, an installable web manifest, and an SVG favicon. The service worker caches safe same-origin GET guidance network-first with cache fallback and bypasses all APIs and non-GET requests.
- **Globalization:** build-safe dictionary localization in ten languages, English fallback, persisted language selection, and automatic RTL for Arabic and Persian. English-authored manufacturer directions remain intact and are identified with a translated notice.
- **Accessibility:** skip link, landmarks, visible focus rings, 44px+ touch targets, `aria-current` navigation, live regions, reduced-motion-safe transitions, and semantic headings.
- **Flowy helper:** a 10-language articulated inline-SVG repair companion with a local, source-constrained drawer, route shortcuts, validated diagnosis resume, offline status, discreet Rest/Wake control, circular theme ripples, opt-outable once-per-session auto-dark behavior, and RTL-aware, collision-conscious 56px mobile placement.
- **Security:** env validation with a server-only guard, sensitive-key-redacting structured logger, compatible CSP and production security headers (including host-scoped HSTS), resilient error boundaries, constant-time admin token guard.

## Getting started

Prerequisites: **Node.js 20+** (built and verified on Node 24).

```bash
npm install                # installs deps and runs `prisma generate` via postinstall
cp .env.example .env.local # then fill in values (see below)
npx prisma migrate dev     # create/migrate the local SQLite database
npm run dev
```

Open **http://localhost:3000**.

### Environment variables

Copy `.env.example` to `.env.local` (gitignored) and set:

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes (runtime) | `file:./dev.db` for local SQLite (path is relative to `prisma/schema.prisma`). On Railway, retain the persistent `/data` volume and `file:/data/prod.db`. |
| `VOTE_HASH_SALT` | Yes (for voting) | Salt for privacy-preserving voter hashes. Generate with `openssl rand -hex 32`. |
| `NEXT_PUBLIC_SITE_URL` | Yes (prod) | Canonical origin for metadata/canonical URLs. Defaults to `http://localhost:3000`. |
| `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile server key; verification is skipped cleanly when unset, fails closed when set. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional | Public Turnstile widget key. |
| `ADMIN_API_TOKEN` | Optional | Token for future admin/moderation routes (constant-time compared). |
| `NEXT_PUBLIC_ADS_ENABLED` | Optional | Display ads stay **disabled** (`false`) until production approval. |
| `NEXT_PUBLIC_GOOGLE_ADS_ID` | Optional | Google Ads measurement ID; tag and events require explicit optional-measurement consent. |

`.env.local`, `.env`, and all local SQLite `.db` files are gitignored — **never commit real secrets.**

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates Next.js route types, then runs strict `tsc --noEmit` (works from a clean clone) |
| `npm run validate:trees` | Graph-integrity validation of all diagnostic trees |
| `npm test` / `npm run test:watch` | Vitest unit + component + real-SQLite API tests |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:generate` | Regenerate the Prisma client |

Tests apply the **real migrations** to disposable SQLite databases under `/tmp` (never your dev/prod database), then exercise the actual route handlers and components. The v0.9.3 release suite passes **623 tests across 83 files**. Its production build generated **715 static pages**; responsive, accessibility, and HTTP smoke checks are recorded in the release progress report.

## Project layout

```
prisma/            schema + migrations (SQLite dev; switch provider for PostgreSQL prod)
scripts/           validate-trees.ts CLI
src/
  app/             routes: /, /diagnose (index, brand/appliance hubs and [slug] trees), /brands,
                   /error-codes (directory and brand/code guides), /emergency, /tools (hub and utilities),
                   /tools/triage-helper,
                   /my-appliances, /fix-or-replace, /how-it-works, /about, /contact,
                   /privacy-policy, /terms, /api/votes, /api/repair-costs, sitemap, robots, manifest, OG images
  components/      diagnostic engine + cards, catalog browser, search dialog/trigger/finder, theme toggle,
                   header/footer, homeowner tools, i18n dictionaries, PWA registration/offline status,
                   fix-vs-replace calculator, JSON-LD, print button
  data/trees/      30 safety-gated trees + registry (typed, source-cited)
  data/error-codes/ eight category JSON catalogs + typed search/filter index
  data/            brand/category directory metadata and command-palette index
  lib/             env, db, logger, diagnostics (validator/stats/provenance), search scoring,
                   theme store, fix-vs-replace model, SEO helpers, security, privacy
  types/           strict diagnostic tree and catalog contracts
tests/             unit/ (components, libs), api/ (real route handlers against real SQLite)
VERIFICATION_TODO.md   human sign-off checklist for all unverified content
CHANGELOG.md           release notes
```

## Content verification

Every tree stores structured `sources` with per-source `verificationStatus` and a `lastCheckedAt` date for public-document review, surfaced separately from human technician review. Any claim not confirmed against primary manufacturer documentation is marked `needs_review` and tracked in **`VERIFICATION_TODO.md`** — do not publish those items as confirmed fact until a human signs them off.

## Deployment

The existing Railway configuration generates Prisma Client, builds Next.js, deploys migrations, and starts the app. Keep its persistent volume mounted at `/data` and `DATABASE_URL=file:/data/prod.db` so vote records survive redeploys; also retain the existing environment variables. Other Node hosts need durable storage for SQLite or a separately planned database-provider migration. Keep ads disabled until content verification, legal/privacy pages, and ad-network approval are complete.
