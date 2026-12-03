# Decisions

## Decision 1: Full-stack Next.js App Router (Later reversed)
- **Chose:** Originally considered a separate Express backend + Vite React frontend.
- **Rejected:** Keeping two separate servers and `package.json` files.
- **Why:** Wanted a single full-stack Next.js (App Router, JavaScript) codebase with `/api/*` route handlers and Server Components, reducing setup and deployment complexity.
- **Later reversed:** Switched from the initial Express + Vite plan to Next.js App Router before writing application code so everything runs and deploys as one Next.js app.

## Decision 2: Direct SQL with `pg` instead of an ORM (Prisma / Drizzle)
- **Chose:** Plain parameterized SQL queries using the `pg` driver (`src/lib/db.js`).
- **Rejected:** Prisma or Drizzle ORM.
- **Why:** Fewer abstractions to learn or debug, full control over `FOR UPDATE` row locking, CTEs for server-side filtering/pagination, and straightforward SQL schema scripts.

## Decision 3: Deriving `fill_state` dynamically instead of storing a column
- **Chose:** Compute `Open`, `Partially Filled`, `Filled`, and `Closed` from `COUNT(signups)`, `required_headcount`, and `is_closed`.
- **Rejected:** Storing a mutable `fill_state` text column on `shifts`.
- **Why:** Guarantees `fill_state` can never be set manually or drift out of sync with actual signups.

## Decision 4: HMAC-SHA256 signed cookies with `node:crypto` instead of `jsonwebtoken`
- **Chose:** A small signed-payload helper in `src/lib/session.js` using Node's built-in `crypto` module and `timingSafeEqual`.
- **Rejected:** Adding `jsonwebtoken` or a database `sessions` table.
- **Why:** Zero extra dependencies, stateless verification in Server Components and API routes, and easy to explain end-to-end.

## Decision 5: Enforcing `shift_history` immutability in both API and PostgreSQL
- **Chose:** No `PATCH`/`PUT`/`DELETE` routes for history, plus a PostgreSQL `BEFORE UPDATE OR DELETE` trigger (`trg_shift_history_immutable`) in `db/schema.sql`.
- **Rejected:** Relying only on omitting UI edit/delete buttons.
- **Why:** Even direct SQL updates or future code bugs cannot rewrite or delete timeline records.

## Decision 6: Using `--webpack` for Next.js 16 on Windows
- **Chose:** `next dev --webpack` and `next build --webpack` in `package.json`.
- **Rejected:** Default Next.js 16 Turbopack bundler.
- **Why:** Turbopack failed on Windows with `os error 5` when creating a junction point for `pg` inside `.next/node_modules`, and its dev cache held stale exports across edits.
