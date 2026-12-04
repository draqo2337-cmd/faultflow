# FaultFlow

Mobile-first, interactive **Yes/No troubleshooting** for home appliances, with mandatory safety gates, source-verified diagnostic trees, honest community fix-rate telemetry, and a Fix-vs-Replace cost calculator (calculator arrives in Phase 5).

Built with **Next.js 16 (App Router, Cache Components) · TypeScript (strict) · Tailwind CSS 4 · Prisma (SQLite dev / PostgreSQL prod) · Zod · Vitest + Testing Library**.

> **Project status:** Phases 1–4 complete and verified (foundation, diagnostic engine + 3 seed trees, database + voting API). Search, calculator, Workshop Mode, SEO/ads, and final QA are later phases. All diagnostic content is `needs_review` pending human sign-off — see `VERIFICATION_TODO.md`. **No votes or fix-rate statistics are fabricated.**

## Implemented so far

- **3 source-cited seed diagnostic trees** (Bosch washer E18, LG washer UE/uE, Whirlpool dishwasher not draining), each with mandatory safety gates, certainty labels (`confirmed_fault` / `possible_cause`), cost estimates, and pro hard-stops.
- **Interactive engine:** one focused step per screen, clickable breadcrumb backtracking, reset, ARIA-live announcements. Safety gates are enforced in both the UI and the handler.
- **Graph validator** (`npm run validate:trees`): broken links, orphans, cycles, dead ends, missing sources, invalid dates/costs, and — fail-safe — any instruction-carrying node reachable without a preceding safety gate.
- **Voting API** `GET/POST /api/votes`: Zod strict validation, same-origin checks, sliding-window rate limiting, cookie/network dedupe (HTTP 409), honeypot + optional Cloudflare Turnstile, transactional vote + aggregate writes.
- **Honest statistics:** fix-rate percentages stay hidden below **15 real reports**; Low/Moderate/High confidence bands at 15/30/100; automatic editorial-review flag when >50% of ≥15 reports say "still broken".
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
| `DATABASE_URL` | Yes (runtime) | `file:./dev.db` for local SQLite (path is relative to `prisma/schema.prisma`). Use a PostgreSQL URL in production. |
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
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run validate:trees` | Graph-integrity validation of all diagnostic trees |
| `npm test` / `npm run test:watch` | Vitest unit + component + real-SQLite API tests |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:generate` | Regenerate the Prisma client |

Tests apply the **real migrations** to a dedicated `prisma/test.db` (never your dev/prod database), then exercise the actual route handlers and components. Latest run: **48/48 passing**.

## Project layout

```
prisma/            schema + migrations (SQLite dev; switch provider for PostgreSQL prod)
scripts/           validate-trees.ts CLI
src/
  app/             routes: /, /diagnose (index, brand+appliance hub, [slug] tree), /api/votes
  components/      diagnostic engine, safety gate, question/resolution cards, vote widget
  data/trees/      the 3 seed trees + registry (typed, source-cited)
  lib/             env, db, logger, diagnostics (validator/stats/provenance), security, privacy
  types/           strict diagnostic tree contracts
tests/             unit/, api/ (real route handlers against real SQLite)
VERIFICATION_TODO.md   human sign-off checklist for all unverified content
```

## Content verification

Every tree stores structured `sources` with per-source `verificationStatus` and a `lastVerifiedAt` date, surfaced in the UI. Any claim not confirmed against primary manufacturer documentation is marked `needs_review` and tracked in **`VERIFICATION_TODO.md`** — do not publish those items as confirmed fact until a human signs them off.

## Deployment

Deploy to Vercel (or any Node host). For production, switch the Prisma datasource provider to `postgresql`, set `DATABASE_URL` and `VOTE_HASH_SALT`, and run `prisma migrate deploy`. Keep ads disabled until content verification, legal/privacy pages, and ad-network approval are complete.
