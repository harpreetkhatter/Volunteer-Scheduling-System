# Architecture

## Moving Pieces
- **Browser (Client):** Renders Next.js pages and interactive client components, sending HTTP requests to Next.js Route Handlers under `/api/*`.
- **Next.js Server (App Router + API Routes):** Serves pages (Server Components and Client Components) and handles all business logic, authentication, authorization, and SQL queries inside `src/app/api/**`.
- **Supabase PostgreSQL Database:** Stores all persistent application data (`users`, `programs`, `shifts`, `signups`, `shift_history`, etc.), accessed from the Next.js server via the `pg` connection pool in `src/lib/db.js`.

## Where Each Piece Runs
- **Client UI:** Runs in the user's browser.
- **Next.js App & API:** Runs on the Node.js server (locally on `localhost:3000`; in production on Vercel or Render).
- **Database:** Runs on Supabase managed PostgreSQL.

## Representative Request Path
*(To be filled in once authentication and shift signup are implemented.)*

## What We Decided Not to Build
*(To be filled in as scope decisions are made.)*
