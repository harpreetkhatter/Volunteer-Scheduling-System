# Plan

## Build Order
1. **Phase 1 — Project & Database Setup:** Initialize Next.js App Router project, connect `pg` pool to Supabase PostgreSQL, verify `/api/health`.
2. **Phase 2 — Database Schema & Auth:** Users table, coordinator/volunteer roles, password hashing, HTTP-only session cookies, server-side role checks, and Login/Signup UI.
3. **Phase 3 — Program Management & Membership:** Programs CRUD, archive/restore without data loss, coordinator-managed volunteer membership, and `/programs` + `/programs/[id]` UI.
4. **Phase 4 — Shifts & Derived Fill State:** Shifts inside programs with server-derived `Open`, `Partially Filled`, `Filled`, and `Closed` states.
5. **Phase 5 — Signups & Lifecycle Rules:** Self/coordinator signups, duplicate & overlap prevention, closing past shifts, and signup/cancel/close UI.
6. **Phase 6 — Server-Side Shift Discovery:** Search, filters, sorting, and pagination on `/api/shifts` and `/shifts`.
7. **Phase 7 — Recurring Schedules & CSV Export:** Bulk weekly shift generation with holiday/duplicate skipping, plus program roster CSV export.
8. **Phase 8 — Dashboard:** Weekly metrics, fill-state & program breakdowns, and 8-week signup chart on `/`.
9. **Phase 9 — Immutable History & Understaffed Alerts:** Append-only shift timeline + 3-day understaffed alerts with dismiss and re-trigger on cancellation.
10. **Phase 10 — Seed Data, Polish & Deployment:** Demo data, documentation, and `SUBMISSION.md`.

## Why That Order
- Auth and roles had to come first because every subsequent endpoint enforces coordinator vs. volunteer permissions on the server.
- Programs and memberships preceded shifts because shifts belong to programs and volunteer visibility depends on membership.
- History and alerts came after all state-changing actions existed so every transition (create, signup, cancel, close) could be logged cleanly in one pass.

## Estimated vs. Actual
- **Estimated:** ~12 hours across multiple focused sessions.
- **Actual:** Built incrementally task-by-task with `next build --webpack` verified after every step.

## What We Cut
- All optional stretch ideas (email reminders, waitlists, volunteer availability matching, check-in) were deliberately omitted to keep all 10 core requirements complete and well-tested.
