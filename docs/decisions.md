# Decisions

## 1. Full-stack Next.js instead of a separate backend and frontend
- **Decision:** Build the entire application in one Next.js App Router project (`src/app/` for pages and `src/app/api/` for backend routes).
- **Reason:** Having one project, one `package.json`, and one deployment target kept setup simple and avoided managing CORS and two separate servers.
- **Alternative:** Building a separate Express.js API server and a Vite React frontend.
- **Trade-off:** Simpler to run and deploy, though backend and frontend code share the same repository and runtime.

## 2. Writing SQL directly instead of using an ORM
- **Decision:** Write SQL queries directly in `src/lib/db.js` and the API routes instead of using an ORM like Prisma or Drizzle.
- **Reason:** Writing SQL directly made it clear how transactions (`BEGIN` / `COMMIT` / `FOR UPDATE`), joins, `COUNT`, and `LIMIT/OFFSET` pagination work, which is also easier to explain in an interview.
- **Alternative:** Using Prisma ORM with generated types and migration files.
- **Trade-off:** More SQL strings to write by hand, but zero ORM abstraction and full control over queries and database triggers.

## 3. Deriving shift fill state instead of storing it as a column
- **Decision:** Do not store a `fill_state` column on `shifts`. Instead, compute `Open`, `Partially Filled`, `Filled`, and `Closed` from `COUNT(signups)`, `required_headcount`, and `is_closed` (`deriveFillState` in `src/lib/shift-utils.js` and SQL `CASE` expressions).
- **Reason:** The assignment requires that fill state can never be set manually and always reflects actual signups.
- **Alternative:** Storing a `fill_state` column on `shifts` and updating it in application code after every signup or cancellation.
- **Trade-off:** Fill state can never get out of sync with `signups`, at the small cost of counting `signups` whenever shifts are queried.

## 4. Preventing overlapping signups with `FOR UPDATE` row locking
- **Decision:** Wrap `POST /api/shifts/[id]/signups` in a database transaction that locks the shift row (`SELECT ... FOR UPDATE OF s`), checks capacity and time overlaps (`shiftsOverlap`), and then inserts into `signups`.
- **Reason:** Without locking the shift row, two volunteers signing up at the exact same time could both pass the headcount check and overfill the shift.
- **Alternative:** Checking capacity without a transaction lock, or handling it only in the frontend UI.
- **Trade-off:** Slightly more code in the signup route, but prevents race conditions and guarantees business rules are enforced on the server.

## 5. Server-side role checks with signed HTTP-only cookies
- **Decision:** Store a signed token (`payload + HMAC-SHA256` signature) in an `httpOnly` cookie (`vs_session`) and check roles in `requireAuth()` / `requireCoordinator()` on every protected route.
- **Reason:** Keeps the user logged in across refreshes without storing sessions in a database table, and blocks unauthorized requests even if someone calls `/api/*` directly.
- **Alternative:** Storing session IDs in a PostgreSQL `sessions` table, or using an external auth provider.
- **Trade-off:** Very lightweight and stateless, though a logged-out token cannot be revoked server-side before its 7-day expiry other than clearing the cookie in the browser.

## 6. Revising the `shift_history` immutability trigger (Changed decision)
- **Decision:** Keep `shift_history` append-only with no edit/delete API endpoints and a PostgreSQL `BEFORE UPDATE OR DELETE` trigger (`trg_shift_history_immutable`), then later update the trigger function (`prevent_shift_history_mutation` in commit `e605358`) to allow `DELETE` only when the parent shift row has already been deleted.
- **Reason:** Initially, the trigger blocked every `DELETE` on `shift_history`. When testing shift deletion (`DELETE /api/shifts/[id]`), PostgreSQL's `ON DELETE CASCADE` tried to remove the shift's history rows and the trigger threw an error, breaking shift deletion.
- **Alternative:** Removing `ON DELETE CASCADE` or using soft-deletes on `shifts` instead of deleting shifts.
- **Trade-off:** Coordinators can still delete shifts cleanly while direct `UPDATE` or `DELETE` on `shift_history` remains blocked in the database.
