# Architecture

## Technologies Used and Why

- **Next.js (App Router, JavaScript):** Used for both the frontend pages and the backend API routes in one project. I chose Next.js instead of a separate backend and frontend so there is only one codebase to run and deploy.
- **React & `lucide-react`:** Used for client components and sidebar/page icons.
- **PostgreSQL on Supabase:** Used to store all relational data and run parameterized SQL queries directly without an ORM.
- **`bcryptjs` & Node `crypto`:** Used for hashing passwords and signing session cookies.

## Frontend Structure

Pages live under `src/app/` and use a shared shell (`src/components/layout/AppShell.js`, `Sidebar.js`, and `Topbar.js`) wrapped in a `ToastProvider` (`src/components/ui/Toast.js`) in `src/app/layout.js`:

- `/` — Role-based dashboard (`CoordinatorDashboard` or `VolunteerDashboard`), or a sign-in/sign-up landing card when logged out.
- `/login` and `/signup` — Authentication forms.
- `/programs` and `/programs/[id]` — Program list, archive/restore, volunteer membership, shifts, recurring schedule generator, and CSV roster export.
- `/shifts` and `/shifts/[id]` — Server-side shift search, filters, sorting, pagination, and shift detail/timeline view.
- `/my-signups` — Volunteer view of their own signups.
- `/alerts` — Understaffed shifts within the next 3 days, with a count badge in the sidebar.
- `/history`, `/volunteers`, `/recurring` — Coordinator views for activity history, managing volunteers, and recurring schedules.

Interactive client components live in `src/components/`, and reusable UI pieces (`Badge`, `Button`, `Card`, `Modal`, `Pagination`, `Toast`) live in `src/components/ui/`.

## Backend / API Structure

All backend logic lives in Next.js Route Handlers under `src/app/api/`:

- `/api/health` — Checks database connectivity with `SELECT NOW()`.
- `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` — Account creation, sign-in, sign-out, and current user lookup.
- `/api/users` — Coordinator-only user list.
- `/api/programs` and `/api/programs/[id]` (plus `/archive`, `/restore`, `/members`, `/shifts`, `/recurring-shifts`, `/roster.csv`) — Program CRUD, archiving, membership, shift creation, bulk recurring generation, and CSV export.
- `/api/shifts` and `/api/shifts/[id]` (plus `/signups`, `/close`, `/history`) — Search/filter/sort/pagination, shift editing/deleting, signups/cancellations, closing past shifts, and shift timeline notes.
- `/api/alerts` and `/api/alerts/[shiftId]/dismiss` — Understaffed alerts and dismissal.
- `/api/dashboard` — Weekly stats, fill-state counts, program breakdown, and 8-week signup counts.

Shared server helpers sit in `src/lib/` (`db.js`, `auth.js`, `session.js`, `permissions.js`, `shift-utils.js`, `shift-query.js`, `recurring-utils.js`, `dashboard.js`, `history.js`, `alerts.js`).

## Database Connection

`src/lib/db.js` sets up a reusable PostgreSQL connection using `DATABASE_URL` from `.env`, enables SSL for remote databases like Supabase, and reuses the same connection in development so hot reloads do not keep opening new connections.

The database schema is defined in `db/schema.sql` and applied using `npm run db:setup` (`scripts/setup-db.js`).

## Authentication and Role-Based Access

- Passwords are hashed with `bcryptjs` (`hashPassword` / `verifyPassword` in `src/lib/session.js`).
- When a user signs in or signs up, the server creates a signed session token (`payload + HMAC-SHA256 signature` using `SESSION_SECRET`) and stores it in an `httpOnly` cookie named `vs_session`.
- Every protected API route calls `requireAuth()` or `requireCoordinator()` from `src/lib/auth.js` (backed by `checkAuth()` and `checkCoordinator()` in `src/lib/permissions.js`) so permissions are checked on the server, not just hidden in the UI.

## How a Typical Action Works (Volunteer Signing Up for a Shift)

1. A volunteer clicks **Sign Up** on `/shifts` or `/programs/[id]`, which sends `POST /api/shifts/[id]/signups` with their session cookie.
2. The route handler calls `requireAuth()` to read and verify the `vs_session` cookie.
3. The handler opens a PostgreSQL transaction (`BEGIN`) and locks the shift row (`SELECT ... FOR UPDATE OF s`) joined with its program.
4. The server checks that the program is not archived, the shift is not closed, the volunteer belongs to `program_memberships`, there is no duplicate signup, the shift is not already full, and the shift's time window does not overlap any other shift the volunteer already holds (`shiftsOverlap()` in `src/lib/shift-utils.js`).
5. If all checks pass, it inserts the signup into `signups`, logs `signup` and (if the state changed) `fill_state_change` into `shift_history`, commits (`COMMIT`), and returns `201` with the new `signup_count` and derived `fill_state`.
