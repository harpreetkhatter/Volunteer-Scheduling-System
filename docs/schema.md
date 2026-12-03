# Schema

All tables are defined in `db/schema.sql` and stored in PostgreSQL on Supabase.

## Tables

### `users`
Stores both coordinator and volunteer accounts.
- `id` (`SERIAL`, Primary Key) — Unique user ID.
- `name` (`TEXT`, `NOT NULL`) — User's display name.
- `email` (`TEXT`, `NOT NULL`, `UNIQUE`) — Lowercased login email.
- `password_hash` (`TEXT`, `NOT NULL`) — Bcrypt hash of the password.
- `role` (`TEXT`, `NOT NULL`, `CHECK (role IN ('coordinator', 'volunteer'))`) — Determines coordinator vs. volunteer permissions.
- `created_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`) — When the account was created.

### `programs`
Stores volunteer programs created by coordinators.
- `id` (`SERIAL`, Primary Key) — Unique program ID.
- `name` (`TEXT`, `NOT NULL`) — Program name.
- `description` (`TEXT`, `NOT NULL`, `DEFAULT ''`) — Short description of the program.
- `is_archived` (`BOOLEAN`, `NOT NULL`, `DEFAULT FALSE`) — Hides archived programs from default views without deleting their shifts or signups.
- `created_by` (`INTEGER`, `NOT NULL`, Foreign Key -> `users(id)`) — Coordinator who created the program.
- `created_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`) — When the program was created.

### `program_memberships`
Links volunteers to the programs they belong to.
- `id` (`SERIAL`, Primary Key) — Membership row ID.
- `program_id` (`INTEGER`, `NOT NULL`, Foreign Key -> `programs(id) ON DELETE CASCADE`) — The program.
- `volunteer_id` (`INTEGER`, `NOT NULL`, Foreign Key -> `users(id) ON DELETE CASCADE`) — The volunteer.
- `created_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`) — When the volunteer was added.
- `UNIQUE (program_id, volunteer_id)` — Prevents adding the same volunteer twice to the same program.

### `shifts`
Stores scheduled volunteer shifts inside programs.
- `id` (`SERIAL`, Primary Key) — Unique shift ID.
- `program_id` (`INTEGER`, `NOT NULL`, Foreign Key -> `programs(id) ON DELETE CASCADE`) — Program this shift belongs to.
- `shift_date` (`DATE`, `NOT NULL`) — Date of the shift.
- `start_time` (`TIME`, `NOT NULL`) — Start time of the shift.
- `duration_minutes` (`INTEGER`, `NOT NULL`, `CHECK (duration_minutes > 0)`) — Length of the shift in minutes.
- `location` (`TEXT`, `NOT NULL`) — Where the shift takes place.
- `required_headcount` (`INTEGER`, `NOT NULL`, `CHECK (required_headcount > 0)`) — Number of volunteers needed.
- `is_closed` (`BOOLEAN`, `NOT NULL`, `DEFAULT FALSE`) — Set to `TRUE` when a coordinator closes a past shift.
- `closed_at` (`TIMESTAMPTZ`, nullable) — When the shift was closed.
- `created_by` (`INTEGER`, `NOT NULL`, Foreign Key -> `users(id)`) — Coordinator who created the shift.
- `created_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`) — Creation timestamp.
- Index `idx_shifts_program_date` on `(program_id, shift_date, start_time)` speeds up program shift lookups and duplicate checks.

Note: `fill_state` (`Open`, `Partially Filled`, `Filled`, `Closed`) is not stored as a column on `shifts`. It is always calculated from the number of rows in `signups`, `required_headcount`, and `is_closed`.

### `signups`
Links volunteers to the shifts they signed up for.
- `id` (`SERIAL`, Primary Key) — Signup ID.
- `shift_id` (`INTEGER`, `NOT NULL`, Foreign Key -> `shifts(id) ON DELETE CASCADE`) — The shift.
- `volunteer_id` (`INTEGER`, `NOT NULL`, Foreign Key -> `users(id) ON DELETE CASCADE`) — The volunteer signed up.
- `created_by` (`INTEGER`, `NOT NULL`, Foreign Key -> `users(id)`) — Who made the signup (either the volunteer or a coordinator).
- `created_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`) — When the signup happened.
- `UNIQUE (shift_id, volunteer_id)` — Prevents duplicate signups for the same shift.
- Index `idx_signups_volunteer` on `(volunteer_id)` speeds up overlap checks and volunteer signup queries.

### `shift_history`
Stores an append-only timeline of everything that happened to a shift.
- `id` (`SERIAL`, Primary Key) — Event ID.
- `shift_id` (`INTEGER`, `NOT NULL`, Foreign Key -> `shifts(id) ON DELETE CASCADE`) — Related shift.
- `event_type` (`TEXT`, `NOT NULL`, `CHECK (event_type IN ('created', 'signup', 'cancellation', 'fill_state_change', 'note'))`) — Type of timeline event.
- `actor_id` (`INTEGER`, `NOT NULL`, Foreign Key -> `users(id)`) — User who performed the action.
- `target_user_id` (`INTEGER`, nullable, Foreign Key -> `users(id)`) — Volunteer affected by a signup or cancellation.
- `old_state` (`TEXT`, nullable) — Previous fill state (for `fill_state_change`).
- `new_state` (`TEXT`, nullable) — New fill state (for `fill_state_change`).
- `note` (`TEXT`, nullable) — Text for coordinator notes.
- `created_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`) — Event timestamp.
- Trigger `trg_shift_history_immutable` blocks `UPDATE` and direct `DELETE` on `shift_history` (only allowing cascade deletion if the parent shift itself is deleted).

### `alert_dismissals`
Tracks which understaffed shift alerts a coordinator has dismissed.
- `shift_id` (`INTEGER`, Primary Key, Foreign Key -> `shifts(id) ON DELETE CASCADE`) — Dismissed shift.
- `dismissed_by` (`INTEGER`, `NOT NULL`, Foreign Key -> `users(id)`) — Coordinator who dismissed the alert.
- `dismissed_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`) — When it was dismissed.

## Relationships in Simple Terms

- **One user to many programs:** One coordinator can create many programs (`programs.created_by`).
- **Many volunteers to many programs:** A volunteer can belong to many programs, and a program can have many volunteers, connected through `program_memberships`.
- **One program to many shifts:** Every shift belongs to one program (`shifts.program_id`), and a program has many shifts.
- **Many volunteers to many shifts:** Volunteers sign up for shifts through `signups`, where each row connects one volunteer to one shift.
- **One shift to many history events:** Every shift has a timeline of events in `shift_history`.
- **One shift to zero or one alert dismissal:** A shift can have at most one active dismissal row in `alert_dismissals`.
