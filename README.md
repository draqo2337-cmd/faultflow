# FaultFlow

Step-by-step troubleshooting for home appliances. You answer simple
yes/no questions, and FaultFlow walks you through safe checks based on
manufacturer documentation — with a clear stop point when a repair
belongs to a professional.

It also has a Fix-vs-Replace calculator, so you can compare a repair
quote against the cost of a new appliance before deciding.

## What's inside

- 30 interactive diagnostic trees across eight appliance categories
- 400 error-code guides, each citing its source
- Safety gates before any instruction that could be hazardous
- Ten languages, including Persian and Arabic (RTL)
- Works as an installable PWA, with dark mode

## Status and safety

This is an MVP (v0.9.3), still in development. The diagnostic content
is based on published manufacturer documents, but it has **not yet had
a human technician review** — see `VERIFICATION_TODO.md` for what is
still pending sign-off. Nothing here replaces the manual for your exact
model, and electrical or gas work should go to a qualified technician.

Community fix-rate numbers stay hidden until there are enough real
reports to mean something. No statistics are made up.

## Run it locally

Requirements: Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local
npx prisma migrate dev
npm run dev
```

Then open http://localhost:3000.

The variables you need are listed in `.env.example`; `DATABASE_URL`
and `VOTE_HASH_SALT` are the required ones for local use. Never commit
real secrets.

## Tests

```bash
npm test               # unit, component and API tests
npm run validate:trees # checks every diagnostic tree for safety gates
npm run typecheck
npm run lint
```

## How it's built

Next.js 16 and TypeScript, Tailwind CSS, Prisma with SQLite, Zod for
validation, Vitest for tests. Diagnostic trees and error-code data live
in `src/data/`; each tree carries its sources and verification status.

Release history is in `CHANGELOG.md`.
