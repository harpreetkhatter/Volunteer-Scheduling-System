# AI Prompts

## 1. How I used AI

I used AI as a coding assistant while building this project step by step. I used it to break the assignment into smaller tasks, discuss database table designs, write initial versions of API routes and UI components, and debug build or SQL errors.

For every feature, I reviewed the suggested code, tested it locally against my Supabase database, and made adjustments when something did not work as expected or when I wanted a cleaner UI.

## 2. Prompts I used

*(Representative examples of the prompts I used during development, grouped by feature area.)*

- **Database and setup:**
  - *"Help me set up a Next.js App Router project connected to Supabase PostgreSQL, with a `/api/health` endpoint to verify the connection."*
- **Program and shift relationships:**
  - *"How should I structure the tables for users, programs, program memberships, and shifts so a volunteer can belong to multiple programs and can only sign up for shifts in their programs?"*
- **Shift lifecycle and overlap rules:**
  - *"How do I check in JavaScript and PostgreSQL that a volunteer is not signing up for two shifts with overlapping date and time windows, while still allowing back-to-back shifts?"*
  - *"How should I derive shift fill state (`Open`, `Partially Filled`, `Filled`, `Closed`) from signup counts instead of storing it manually?"*
- **Server-side filtering and recurring shifts:**
  - *"How can I do text search, program/fill-state/date filters, sorting, and pagination on the server in PostgreSQL without loading all shifts to the browser?"*
  - *"How can I generate weekly recurring shifts across a date range, skip holiday dates and existing shifts at the same date and time, and return created vs. skipped dates?"*
- **Role-based access and debugging:**
  - *"How do I enforce coordinator vs. volunteer permissions on the server in Next.js API routes?"*
  - *"Why am I getting `TypeError: requireCoordinator is not a function` when calling `/api/users` in `npm run dev`?"*

## 3. Where AI suggestions needed improvement

1. **Turbopack vs. Webpack on Windows (`next build` and `next dev`):**
   - **What happened:** The default Next.js 16 Turbopack bundler failed on Windows with `os error 5` during `next build`, and later `npm run dev` kept a stale cached version of `src/lib/auth.js` that caused `requireCoordinator is not a function`.
   - **What changed:** Switched `dev` and `build` scripts in `package.json` to use `--webpack` (`next dev --webpack` and `next build --webpack`) and restarted the dev server.
   - **What I learned:** Build tools can behave differently on Windows file systems, and stale dev caches can cause confusing import errors even when the file on disk is valid.

2. **History immutability trigger blocking shift deletion:**
   - **What happened:** The first version of `prevent_shift_history_mutation()` in `db/schema.sql` raised an exception on every `UPDATE` or `DELETE` on `shift_history`. Because `shift_history.shift_id` has `ON DELETE CASCADE`, deleting a shift failed when PostgreSQL tried to cascade-delete its history rows.
   - **What changed:** Updated `prevent_shift_history_mutation()` (commit `e605358`) to allow `DELETE` only when the parent shift no longer exists (`NOT EXISTS (SELECT 1 FROM shifts WHERE id = OLD.shift_id)`), while still blocking all direct edits or deletes on history rows.
   - **What I learned:** Database triggers interact with foreign-key `ON DELETE CASCADE` rules, so triggers need to be tested with parent-row deletions, not just direct queries.

3. **UI layout and role-specific views:**
   - **What happened:** The initial UI pages were basic forms and lists without a shared sidebar or separate volunteer/coordinator dashboards.
   - **What changed:** Reorganized the interface into `AppShell` (`Sidebar` + `Topbar`), separate `CoordinatorDashboard` and `VolunteerDashboard` views, reusable UI components (`src/components/ui/*`), and dedicated pages like `/my-signups`, `/history`, `/volunteers`, and `/recurring`.
   - **What I learned:** Splitting layout, UI primitives, and data-fetching components makes pages easier to read and update.

## 4. What I learned

Using AI helped me move faster on SQL queries, Next.js App Router conventions, and debugging errors, while still requiring me to check how each piece worked together—especially database constraints, transactions, role checks, and testing edge cases in the browser.
