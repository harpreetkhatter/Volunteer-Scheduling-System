# Plan

## How the Project Was Divided

I built the application step by step in small tasks, matching the Git commit history:

1. **Project setup and database connection (Completed)**
   - Initialized the Next.js App Router project .
   - Added `src/lib/db.js` to connect to Supabase PostgreSQL and `GET /api/health` to test the connection.

2. **Authentication and user roles (Completed)**
   - Created the `users` table in `db/schema.sql` and `scripts/setup-db.js`.
   - Added password hashing (`bcryptjs`) and HMAC-SHA256 signed cookies (`src/lib/session.js`, `src/lib/auth.js`).
   - Added server-side role checks (`src/lib/permissions.js`) and `/login` and `/signup` pages.

3. **Programs and membership (Completed)**
   - Added `programs` and `program_memberships` tables.
   - Built APIs and UI (`/programs`, `/programs/[id]`) for creating, editing, archiving, restoring programs, and adding/removing volunteers.

4. **Shifts and signup rules (Completed)**
   - Added `shifts` and `signups` tables.
   - Built shift CRUD, derived fill-state calculation (`Open`, `Partially Filled`, `Filled`, `Closed`), overlap checks, duplicate prevention, and closing past shifts (`/api/shifts/[id]/close`).

5. **Search, filters, sorting, and pagination (Completed)**
   - Built server-side query parsing (`src/lib/shift-query.js`) and `GET /api/shifts` with text search, program/fill-state/date filters, sorting, pagination, and total match count.
   - Built `/shifts` and `/my-signups` pages.

6. **Recurring schedules and CSV export (Completed)**
   - Added `src/lib/recurring-utils.js` and `POST /api/programs/[id]/recurring-shifts` to bulk-create weekly shifts while skipping holidays and existing shifts.
   - Added `GET /api/programs/[id]/roster.csv` to export volunteer hours as CSV.

7. **Dashboard and UI polish (Completed)**
   - Added `src/lib/dashboard.js` and `/api/dashboard` for weekly stats, fill-state breakdown, program breakdown, and 8-week signup counts.
   - Upgraded the layout to a sidebar + topbar shell (`AppShell`, `Sidebar`, `Topbar`) with dashboard charts (`ShiftDonutChart`, `SignupLineChart`) and dedicated pages (`/history`, `/volunteers`, `/recurring`, `/shifts/[id]`).

8. **Activity history and understaffed alerts (Completed)**
   - Added `shift_history` with immutability trigger (`trg_shift_history_immutable`) and coordinator notes.
   - Added `alert_dismissals` and `/alerts` for shifts within 3 days that are still `Open` or `Partially Filled`, including restoring dismissed alerts when a cancellation drops a `Filled` shift back down.

9. **Documentation and deployment (In progress)**
   - **Completed:** Filled out `docs/` and deploy on Vercel. 
   
