# Submission

## Links

- **GitHub repository:** <https://github.com/harpreetkhatter/Volunteer-Scheduling-System>
- **Live application:** <paste your deployed Vercel/Render URL here>

## Notes for the reviewer

- Demo data is seeded in the database with dates relative to the current date so weekly dashboard metrics, 8-week signup history, and 3-day understaffed alerts are populated immediately.
- If hosted on a free tier that sleeps when idle, the first request may take up to a minute to wake.

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Coordinator | `coordinator@example.com` | `password123` |
| Volunteer  | `alice@example.com` | `password123` |
| Volunteer  | `bob@example.com` | `password123` |
| Volunteer  | `carol@example.com` | `password123` |

## Stack

| Layer | What you used | Why |
|-------|---------------|-----|
| Frontend | Next.js App Router (React + CSS) | Single full-stack codebase with Server Components and simple, readable CSS |
| Backend | Next.js Route Handlers (`src/app/api/**`) | Server-side auth, role checks, transactions, and SQL queries |
| Database | PostgreSQL on Supabase  | Relational constraints, `FOR UPDATE` transactions, and hosted persistence |
| Hosting | Vercel (app) + Supabase (DB) | Free-tier friendly with environment variable configuration |

## Goal checklist

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts and roles | Done | Email/password signup & login, HTTP-only signed cookies, server-enforced coordinator/volunteer roles |
| 2 | Programs | Done | Create, edit, archive, and restore programs without deleting shifts or memberships |
| 3 | Shifts inside programs | Done | Create, edit, and delete shifts inside programs with date, time, duration, location, and headcount |
| 4 | Shift lifecycle with rules | Done | Derived `Open`/`Partially Filled`/`Filled`/`Closed` states, duplicate/overlap checks, close after end time |
| 5 | Program membership | Done | Coordinator-managed volunteer memberships; volunteers only see and sign up for their programs |
| 6 | Finding shifts | Done | Server-side search, program/fill-state/date filters, sorting, pagination, and total match count |
| 7 | Recurring schedule & CSV export | Done | Weekly recurring shift generator skipping holidays/duplicates with report; program roster CSV export |
| 8 | Dashboard | Done | Weekly headline metrics, fill-state and program breakdowns, 8-week signup bar chart |
| 9 | Immutable shift history | Done | Append-only timeline (`created`, `signup`, `cancellation`, `fill_state_change`, `note`) protected by DB trigger |
| 10 | Understaffed shift alerts | Done | 3-day understaffed alerts with nav count badge, dismiss, and automatic return on cancellation from Filled |

## How much time did you actually spend?

- Built incrementally across multiple focused sessions (approx. 10–12 hours including testing and documentation).

## What would you do next, with another 12 hours?

- Add end-to-end integration tests hitting a test PostgreSQL database for every API route.
- Add automated shift reminder notifications and a waitlist for `Filled` shifts.
- Add pagination to program shift lists and coordinator volunteer pickers for large organizations.

## What are you least happy with in this codebase, and why?

- `getUnderstaffedAlertCount()` runs inside `src/app/layout.js` on every coordinator page load; under heavy traffic this should be cached or fetched asynchronously.
- Using plain `fetch` in client components without a shared request helper repeats small `try/catch` blocks across forms.
