# Plan

## Build Order
1. **Phase 1 — Project & Database Setup:** Initialize Next.js App Router project, connect `pg` pool to Supabase PostgreSQL, verify `/api/health`.
2. **Phase 2 — Database Schema & Auth:** Users table, coordinator/volunteer roles, password hashing, HTTP-only session cookies, server-side role checks.
3. **Phase 3 — Program Management & Membership:** Programs CRUD, archive/restore without data loss, coordinator-managed volunteer membership.
4. **Phase 4 — Shifts & Derived Fill State:** Shifts inside programs with server-derived `Open`, `Partially Filled`, `Filled`, and `Closed` states.
5. **Phase 5 — Signups & Lifecycle Rules:** Self/coordinator signups, duplicate & overlap prevention, closing past shifts, automated rule tests.
6. **Phase 6 — Server-Side Shift Discovery:** Search, filters, sorting, and pagination on `/api/shifts`.
7. **Phase 7 — Recurring Schedules & CSV Export:** Bulk weekly shift generation with holiday/duplicate skipping, plus program roster CSV export.
8. **Phase 8 — Dashboard:** Weekly metrics, fill-state & program breakdowns, 8-week signup chart.
9. **Phase 9 — Immutable History & Understaffed Alerts:** Append-only shift timeline + 3-day understaffed alerts with dismiss and re-trigger on cancellation.
10. **Phase 10 — Seed Data, Polish & Deployment:** Demo data, final validation, docs completion, live deployment, and `SUBMISSION.md`.

## Session Log
- **Session 1:** Completed Next.js project setup (Task 1.1) and Supabase PostgreSQL connection + `/api/health` (Task 1.2).
