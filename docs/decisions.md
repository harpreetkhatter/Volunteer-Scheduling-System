# Decisions

Log the decisions that actually shaped this codebase — the ones where a real alternative existed and you picked one.

## Decision 1: Full-stack Next.js App Router instead of separate Express + Vite React
- **Chose:** Single Next.js (App Router, JavaScript) project handling both UI pages and `/api/*` route handlers.
- **Rejected:** Separate Express backend + Vite React frontend.
- **Why:** One codebase, one `package.json`, and one deployment target, while still keeping clear server-only API routes for all authorization and database logic.

## Decision 2: Direct SQL with `pg` instead of an ORM (Prisma / Drizzle)
- **Chose:** Plain parameterized SQL queries using the `pg` driver and a shared connection pool (`src/lib/db.js`).
- **Rejected:** Prisma or Drizzle ORM.
- **Why:** Fewer abstractions to learn or debug, full control over transactions, constraints, and server-side filtering/pagination queries, and easier to explain in an interview.

## Decision 3
- **Chose:**
- **Rejected:**
- **Why:**

## Decision 4
- **Chose:**
- **Rejected:**
- **Why:**

## Decision 5
- **Chose:**
- **Rejected:**
- **Why:**
