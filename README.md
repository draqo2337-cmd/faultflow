# FaultFlow

Mobile-first, interactive **Yes/No troubleshooting** for home appliances, with mandatory safety gates, source-verified diagnostic trees, honest community fix-rate telemetry, and a **Fix-vs-Replace cost calculator**.

Built with **Next.js 16 (App Router, Cache Components) · TypeScript (strict) · Tailwind CSS 4 · Prisma + SQLite · Zod · Vitest + Testing Library**.

> **Project status:** v0.4.0. FaultFlow includes eight appliance categories, 24 code-bearing brands across four regions, 339 source-cited error-code entries, dedicated brand/code pages, and 15 interactive diagnostic trees. It now also provides five free homeowner tools: a blink-code counter, warranty-rights/email helper, repair-quote checker, local appliance passport, and hidden energy-waste estimator. The tools hub, navigation, Ctrl+K search, and sitemap surface the new routes. Tools use static/client-side data; the passport stores records only in browser `localStorage`. Exact model applicability is only claimed where cited sources name model identifiers; other records state their source scope and uncertainty. Existing voting, calculator, dark mode, and SEO features remain in place. Diagnostic content remains `needs_review` pending human sign-off — see `VERIFICATION_TODO.md`. **No votes or fix-rate statistics are fabricated.** See `CHANGELOG.md` for release notes.

## Implemented so far

- **3 source-cited seed diagnostic trees** (Bosch washer E18, LG washer UE/uE, Whirlpool dishwasher not draining), each with mandatory safety gates, certainty labels (`confirmed_fault` / `possible_cause`), cost estimates, and pro hard-stops.
- **Catalog expansion:** 339 source-cited code entries across washers, dishwashers, refrigerators, dryers, ovens/ranges, microwaves, air conditioners/mini-splits, and small appliances. All 24 listed brands currently have code entries. 57 entries cite one or more model identifiers/series (145 model-name mentions across 27 unique names); other entries explain that their source does not name exact models.
- **Catalog routes:** `/brands` lists brands by region; `/diagnose/[brand]` groups each brand's codes and diagnostic trees; `/error-codes` filters by code, brand, model, symptom, category, region, and severity; `/error-codes/[brand]/[code]` provides a source-cited guide with safe checks, scope notes, and a repair-or-replace link.
- **Catalog search and SEO:** Ctrl+K indexes all code entries, their cited aliases, and model names. Brand hubs and individual code guides are included in the sitemap with canonical metadata and structured data.
- **12 additional safety-gated diagnostic trees** bring the registry to 15. Each tree remains validated against the existing graph and safety-gate rules.
- **Interactive engine:** one focused step per screen with a visible "Step N of about M" progress line, clickable breadcrumb backtracking, reset/start-over, ARIA-live announcements, focus moved to each new step heading, and safety gates enforced in both the UI and the handler.
- **Site-wide search:** a command-palette style dialog (header button or <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd>) with fuzzy scoring over tools, titles, brands, error codes and symptoms; ARIA combobox/listbox semantics, keyboard navigation, a focus trap, suggestions, and an empty state that links to issue reporting.
- **Diagnostics finder** on `/diagnose`: instant text filtering plus brand, appliance and difficulty chips with live result counts and `aria-pressed` states.
- **Fix-vs-Replace calculator** (`/fix-or-replace`): five-year cost comparison from a repair quote, replacement price, installation, age, expected life and optional energy savings, with a verdict, bar comparison, assumptions and a "how the estimate works" disclosure. The page also contains the **Hidden Energy Waste** estimator, which shows the basis and uncertainty behind extra-kWh and cost scenarios and can apply an estimate to the comparison. Tree pages deep-link the calculator with the lowest pro cost prefilled.
- **Free homeowner tools** (`/tools`): blink-code counter (`/tools/blink-counter`), regional warranty guidance and claim-email helper (`/tools/warranty-rights`), source-scoped repair-quote checker (`/tools/quote-check`), and an appliance passport (`/my-appliances`) with local maintenance reminders and JSON import/export. All tool pages are indexed in Ctrl+K and the sitemap; the estimator has a direct `/fix-or-replace#energy-waste` link.
- **Dark mode:** light/dark/system theme with a pre-paint inline script (no flash), persisted in `localStorage`, exposed through an accessible menu (`menuitemradio`) in the header.
- **How it works** (`/how-it-works`): methodology, badge meanings, safety policy, confidence thresholds (15/30/100 reports), privacy, limitations and corrections.
- **Print-friendly trees:** a print stylesheet plus a "Print guide" button that forces light tokens for paper.
- **Graph validator** (`npm run validate:trees`): broken links, orphans, cycles, dead ends, missing sources, invalid dates/costs, and — fail-safe — any instruction-carrying node reachable without a preceding safety gate.
- **Voting API** `GET/POST /api/votes`: Zod strict validation, same-origin checks, sliding-window rate limiting, cookie/network dedupe (HTTP 409), honeypot + optional Cloudflare Turnstile, transactional vote + aggregate writes.
- **Honest statistics:** fix-rate percentages stay hidden below **15 real reports**; Low/Moderate/High confidence bands at 15/30/100; automatic editorial-review flag when >50% of ≥15 reports say "still broken".
- **SEO & metadata:** canonical URLs, Open Graph/Twitter cards, a generated OG image, JSON-LD (WebSite, WebApplication, BreadcrumbList, Article, FAQPage), `sitemap.xml`, `robots.txt`, a web manifest, and an SVG favicon.
- **Accessibility:** skip link, landmarks, visible focus rings, 44px+ touch targets, `aria-current` navigation, live regions, reduced-motion-safe transitions, and semantic headings.
- **Security:** env validation with a server-only guard, sensitive-key-redacting structured logger, CSP + security headers, constant-time admin token guard.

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

Tests apply the **real migrations** to a dedicated `prisma/test.db` (never your dev/prod database), then exercise the actual route handlers and components. The v0.4.0 release suite passes **201 tests across 28 files**.

## Project layout

```
prisma/            schema + migrations (SQLite dev; switch provider for PostgreSQL prod)
scripts/           validate-trees.ts CLI
src/
  app/             routes: /, /diagnose (index, brand hub, [slug] tree), /brands,
                   /error-codes (directory and brand/code guides), /tools (hub and utilities),
                   /my-appliances, /fix-or-replace, /how-it-works, /api/votes,
                   sitemap, robots, manifest, OG image
  components/      diagnostic engine + cards, catalog browser, search dialog/trigger/finder, theme toggle,
                   header/footer, homeowner tools and fix-vs-replace calculator, JSON-LD, print button
  data/trees/      15 safety-gated trees + registry (typed, source-cited)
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

Every tree stores structured `sources` with per-source `verificationStatus` and a `lastVerifiedAt` date, surfaced in the UI. Any claim not confirmed against primary manufacturer documentation is marked `needs_review` and tracked in **`VERIFICATION_TODO.md`** — do not publish those items as confirmed fact until a human signs them off.

## Deployment

The existing Railway configuration generates Prisma Client, builds Next.js, deploys migrations, and starts the app. Keep its persistent volume mounted at `/data` and `DATABASE_URL=file:/data/prod.db` so vote records survive redeploys; also retain the existing environment variables. Other Node hosts need durable storage for SQLite or a separately planned database-provider migration. Keep ads disabled until content verification, legal/privacy pages, and ad-network approval are complete.
