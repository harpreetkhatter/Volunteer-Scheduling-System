# Architecture

## Moving Pieces
- **Browser (Client):** Renders Next.js App Router pages and interactive client components (`ProgramsClient`, `ProgramShifts`, `ShiftsClient`, `ShiftTimeline`, `AlertsClient`, `Navbar`), sending `fetch` requests to `/api/*`.
- **Next.js Server (App Router + Route Handlers):** Serves Server Components (`/`, `/programs`, `/programs/[id]`, `/shifts`, `/alerts`, `/login`, `/signup`) and handles all authentication, role checks, business rules, CSV generation, and SQL queries inside `src/app/api/**` and `src/lib/**`.
- **Supabase PostgreSQL Database:** Stores all persistent state (`users`, `programs`, `program_memberships`, `shifts`, `signups`, `shift_history`, `alert_dismissals`), accessed via a shared `pg` connection pool in `src/lib/db.js`.

## Where Each Piece Runs
- **Client UI:** Runs in the user's browser.
- **Next.js Server & API:** Runs on Node.js (`localhost:3000` locally; deployable to Vercel or Render).
- **Database:** Runs on Supabase managed PostgreSQL.

## Representative Request Path (`POST /api/shifts/[id]/signups`)
1. The volunteer clicks **Sign Up** on `/shifts` or `/programs/[id]`, sending `POST /api/shifts/12/signups` with the HTTP-only `vs_session` cookie.
2. The route handler calls `requireAuth()` (`src/lib/auth.js`), which verifies the HMAC-SHA256 cookie signature in `src/lib/session.js` and returns the authenticated user (`id`, `role`).
3. A PostgreSQL transaction starts (`BEGIN`) and locks the target shift row (`SELECT ... FOR UPDATE OF s`) joined with `programs`.
4. The server checks: program is not archived, shift is not closed, volunteer belongs to `program_memberships`, no duplicate signup exists, current `signups` count is below `required_headcount`, and no existing signed-up shift overlaps (`shiftsOverlap()` in `src/lib/shift-utils.js`).
5. On success, it inserts the row into `signups`, logs `signup` and (if state changed) `fill_state_change` into `shift_history`, commits (`COMMIT`), and returns `201` with the updated `signup_count` and derived `fill_state`.

## What We Decided Not to Build
- All optional stretch goals (email/SMS reminders, waitlists, availability preferences, mobile check-in, substitute requests, multi-language descriptions) were left out to keep the 10 core requirements solid, well-tested, and maintainable.
