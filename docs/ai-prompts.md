# AI prompts

## 1. Project Setup & Stack Selection
### Prompt
Asked to inspect the empty assignment repo, plan the 10-feature Volunteer Scheduling System step by step, and switch from an Express + Vite React suggestion to a single Next.js + Supabase PostgreSQL stack.
### What you got
A 10-phase task-by-task roadmap and initial Next.js App Router setup (`package.json`, `next.config.mjs`, `src/app/`).
### What you corrected
Clarified that Next.js still requires `react` and `react-dom` as dependencies even when using Next.js as the single full-stack framework.

## 2. Database Connection & Next.js 16 Build on Windows
### Prompt
Asked to add `src/lib/db.js` and `GET /api/health` to verify Supabase connectivity.
### What you got
`pg` connection pool and `/api/health` route, but `next build` failed on Windows with `TurbopackInternalError: failed to create junction point ... Access is denied (os error 5)` and missing `@/*` path alias.
### What you corrected
Added `jsconfig.json` for `@/*` imports and switched `npm run build` (and later `npm run dev`) to `next build --webpack` / `next dev --webpack`.

## 3. Auth Unit Tests & Dev Server Cache
### Prompt
Asked to add password hashing, session cookies, and `requireAuth` / `requireCoordinator` authorization helpers with unit tests.
### What you got
Initial `node --test` run failed with `ERR_MODULE_NOT_FOUND: Cannot find module '.../next/headers'` because `src/lib/auth.js` imported `next/headers`. Later, `npm run dev` threw `TypeError: requireCoordinator is not a function` due to a stale Turbopack dev cache.
### What you corrected
Split pure Node.js password/token helpers into `src/lib/session.js` and role checks into `src/lib/permissions.js` so `node --test` runs cleanly without Next.js, and restarted `npm run dev` with `--webpack`.

## 4. Core Scheduling Features (Programs, Shifts, Signups, Discovery, Recurring, Dashboard, History, Alerts)
### Prompt
Built each feature incrementally: programs & memberships, shifts & derived fill states, transaction-locked signups with overlap checks, server-side `/api/shifts` search/filter/sort/pagination, weekly recurring generator & CSV export, 8-week dashboard, immutable `shift_history` trigger, and 3-day understaffed alerts with dismissal/re-trigger on cancellation.
### What you got
Each route and UI page was built one task at a time, verified with `npm test` (17 unit tests) and `npm run build` after each change.
### What you corrected
Added `FOR UPDATE` row locking in `POST /api/shifts/[id]/signups` so concurrent signups cannot exceed `required_headcount`, and added a PostgreSQL `BEFORE UPDATE OR DELETE` trigger on `shift_history` to guarantee immutability at the database level.
