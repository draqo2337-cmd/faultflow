# FaultFlow

Mobile-first, interactive **Yes/No troubleshooting** for home appliances, with mandatory safety gates, source-verified diagnostic trees, honest community fix-rate telemetry, and a **Fix-vs-Replace cost calculator**.

Built with **Next.js 16 (App Router, Cache Components) · TypeScript (strict) · Tailwind CSS 4 · Prisma + SQLite · Zod · Vitest + Testing Library**.

> **Project status:** v0.6.0. FaultFlow includes eight appliance categories, 30 listed brands, 453 canonical source-cited error-code guides, and 30 interactive diagnostic trees. The Model Finder provides scoped manufacturer rating-plate guidance and cautious prefix hints; global search covers brand hubs, symptom aliases, and normalized error codes. Route-specific metadata, canonicals, dynamic social images, and sitemap coverage include the catalog and Model Finder. US/UK/EU market preferences, safety-gated Pro handoffs, accessible trust/legal pages, and a validated contact form remain intact. Appliance-passport data stays in browser `localStorage`. Diagnostic content remains `needs_review` pending human sign-off — see `VERIFICATION_TODO.md`. Existing vote thresholds and SQLite persistence are preserved. **No human sign-offs, review dates, or community vote counts are fabricated.** See `CHANGELOG.md` for release notes.

## Implemented so far

- **3 source-cited seed diagnostic trees** (Bosch washer E18, LG washer UE/uE, Whirlpool dishwasher not draining), each with mandatory safety gates, certainty labels (`confirmed_fault` / `possible_cause`), cost estimates, and pro hard-stops.
- **Catalog expansion:** 453 canonical source-cited code entries across washers, dishwashers, refrigerators, dryers, ovens/ranges, microwaves, air conditioners/mini-splits, and small appliances. Source-listed aliases and legacy paths remain resolvable. The directory lists 30 brands; actual code/tree coverage varies by brand. Model-series applicability is stated only when the cited source names it; other entries explain their source scope and uncertainty.
- **Catalog routes:** `/brands` lists brands by region; `/diagnose/[brand]` groups each brand's codes and diagnostic trees; `/error-codes` filters by code, brand, model, symptom, category, region, and severity; `/error-codes/[brand]/[code]` provides a source-cited guide with safe checks, scope notes, and a repair-or-replace link.
- **Catalog search and SEO:** Ctrl+K indexes all brand hubs, trees, tools, and code entries with cited aliases, model names, and symptom matches. Brand hubs, diagnostic trees, and code guides have page-specific canonicals and Open Graph/Twitter cards backed by generated social images; the sitemap includes every canonical guide.
- **30 safety-gated diagnostic trees** (15 retained from earlier releases plus 15 catalog-expansion trees). Each tree remains validated against the existing graph and safety-gate rules.
- **Interactive engine:** one focused step per screen with a visible "Step N of about M" progress line, clickable breadcrumb backtracking, reset/start-over, ARIA-live announcements, focus moved to each new step heading, and safety gates enforced in both the UI and the handler.
- **Site-wide search:** a command-palette style dialog (header button or <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd>) with fuzzy scoring over tools, brand hubs, titles, codes, aliases, and homeowner symptom phrases; ARIA combobox/listbox semantics, keyboard navigation, a focus trap, suggestions, and guided paths when no result matches.
- **Diagnostics finder** on `/diagnose`: instant text filtering plus brand, appliance and difficulty chips with live result counts and `aria-pressed` states.
- **Fix-vs-Replace calculator** (`/fix-or-replace`): five-year cost comparison from a repair quote, replacement price, installation, age, expected life and optional energy savings, with a verdict, bar comparison, assumptions and a "how the estimate works" disclosure. Tree pages pass brand/code context without assuming prices; the estimator can apply its scenario to the comparison.
- **Free homeowner tools** (`/tools`): model-number/rating-plate finder (`/tools/model-finder`), blink-code counter (`/tools/blink-counter`), regional warranty guidance and claim-email helper (`/tools/warranty-rights`), source-scoped repair-quote checker (`/tools/quote-check`), energy estimator (`/tools/energy-waste`), and an appliance passport (`/my-appliances`) with local maintenance reminders and JSON import/export. All tool pages are indexed in Ctrl+K and the sitemap; the calculator retains a quick-apply link to the estimator.
- **Dark mode:** light/dark/system theme with a pre-paint inline script (no flash), persisted in `localStorage`, exposed through an accessible menu (`menuitemradio`) in the header.
- **How it works** (`/how-it-works`): methodology, badge meanings, safety policy, confidence thresholds (15/30/100 reports), privacy, limitations and corrections.
- **Trust and feedback:** `/about`, `/contact`, `/privacy-policy`, and `/terms`, plus a dismissible local-data notice and a rate-limited contact form for content issues, model/code requests, and general feedback.
- **Print-friendly trees:** a print stylesheet plus a "Print guide" button that forces light tokens for paper.
- **Graph validator** (`npm run validate:trees`): broken links, orphans, cycles, dead ends, missing sources, invalid dates/costs, and — fail-safe — any instruction-carrying node reachable without a preceding safety gate.
- **Voting API** `GET/POST /api/votes`: Zod strict validation, same-origin checks, sliding-window rate limiting, cookie/network dedupe (HTTP 409), honeypot + optional Cloudflare Turnstile, transactional vote + aggregate writes.
- **Honest statistics:** fix-rate percentages stay hidden below **15 real reports**; Low/Moderate/High confidence bands at 15/30/100; automatic editorial-review flag when >50% of ≥15 reports say "still broken".
- **SEO & metadata:** canonical URLs, unique route-level Open Graph/Twitter cards and generated images, JSON-LD (WebSite, WebApplication, BreadcrumbList, Article, FAQPage, HowTo where visible steps support it), `sitemap.xml`, `robots.txt`, a web manifest, and an SVG favicon.
- **Accessibility:** skip link, landmarks, visible focus rings, 44px+ touch targets, `aria-current` navigation, live regions, reduced-motion-safe transitions, and semantic headings.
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
| `NEXT_PUBLIC_ANALYTICS_DOMAIN` | Optional | Privacy-first analytics domain; no script loads when unset. |

`.env.local`, `.env`, and all local SQLite `.db` files are gitignored — **never commit real secrets.**

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` (strict; run `npm run build` first on a fresh clone so `.next/types` exists) |
| `npm run validate:trees` | Graph-integrity validation of all diagnostic trees |
| `npm test` / `npm run test:watch` | Vitest unit + component + real-SQLite API tests |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:generate` | Regenerate the Prisma client |

Tests apply the **real migrations** to a dedicated `prisma/test.db` (never your dev/prod database), then exercise the actual route handlers and components. The v0.6.0 release suite passes **345 tests across 50 files**; the production build generated **710 prerendered route and image outputs**.

## Project layout

```
prisma/            schema + migrations (SQLite dev; switch provider for PostgreSQL prod)
scripts/           validate-trees.ts CLI
src/
  app/             routes: /, /diagnose (index, brand/appliance hubs and [slug] trees), /brands,
                   /error-codes (directory and brand/code guides), /tools (hub and utilities),
                   /my-appliances, /fix-or-replace, /how-it-works, /about, /contact,
                   /privacy-policy, /terms, /api/votes, sitemap, robots, manifest, OG images
  components/      diagnostic engine + cards, catalog browser, search dialog/trigger/finder, theme toggle,
                   header/footer, homeowner tools and fix-vs-replace calculator, JSON-LD, print button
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
