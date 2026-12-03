# Schema

## Tables

### `users`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | User ID |
| `name` | `TEXT` | `NOT NULL` | Display name |
| `email` | `TEXT` | `NOT NULL`, `UNIQUE` | Lowercased login email |
| `password_hash` | `TEXT` | `NOT NULL` | Bcrypt hash |
| `role` | `TEXT` | `NOT NULL`, `CHECK (role IN ('coordinator', 'volunteer'))` | User role |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Creation timestamp |

### `programs`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Program ID |
| `name` | `TEXT` | `NOT NULL` | Program name |
| `description` | `TEXT` | `NOT NULL`, `DEFAULT ''` | Program details |
| `is_archived` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | Soft-archive flag |
| `created_by` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | Creator coordinator |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Creation timestamp |

### `program_memberships`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Membership ID |
| `program_id` | `INTEGER` | `NOT NULL`, `REFERENCES programs(id) ON DELETE CASCADE` | Program |
| `volunteer_id` | `INTEGER` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | Volunteer |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Joined timestamp |
| — | — | `UNIQUE (program_id, volunteer_id)` | Prevents duplicate membership |

### `shifts`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Shift ID |
| `program_id` | `INTEGER` | `NOT NULL`, `REFERENCES programs(id) ON DELETE CASCADE` | Owning program |
| `shift_date` | `DATE` | `NOT NULL` | Calendar date |
| `start_time` | `TIME` | `NOT NULL` | Start time |
| `duration_minutes` | `INTEGER` | `NOT NULL`, `CHECK (duration_minutes > 0)` | Duration in minutes |
| `location` | `TEXT` | `NOT NULL` | Venue |
| `required_headcount` | `INTEGER` | `NOT NULL`, `CHECK (required_headcount > 0)` | Spots needed |
| `is_closed` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | Closed lock flag |
| `closed_at` | `TIMESTAMPTZ` | nullable | Closed timestamp |
| `created_by` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | Creator coordinator |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Creation timestamp |

### `signups`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Signup ID |
| `shift_id` | `INTEGER` | `NOT NULL`, `REFERENCES shifts(id) ON DELETE CASCADE` | Shift |
| `volunteer_id` | `INTEGER` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | Volunteer |
| `created_by` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | Volunteer or coordinator |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Signup timestamp |
| — | — | `UNIQUE (shift_id, volunteer_id)` | Blocks duplicate signups |

### `shift_history`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Event ID |
| `shift_id` | `INTEGER` | `NOT NULL`, `REFERENCES shifts(id) ON DELETE CASCADE` | Shift |
| `event_type` | `TEXT` | `NOT NULL`, `CHECK (...)` | `created`, `signup`, `cancellation`, `fill_state_change`, `note` |
| `actor_id` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | Acting user |
| `target_user_id` | `INTEGER` | nullable, `REFERENCES users(id)` | Target volunteer |
| `old_state` | `TEXT` | nullable | Previous fill state |
| `new_state` | `TEXT` | nullable | New fill state |
| `note` | `TEXT` | nullable | Coordinator note |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Event timestamp |

### `alert_dismissals`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `shift_id` | `INTEGER` | `PRIMARY KEY`, `REFERENCES shifts(id) ON DELETE CASCADE` | Dismissed shift |
| `dismissed_by` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | Coordinator |
| `dismissed_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Dismissal timestamp |

## Relationships
- **One-to-many:** `users` -> `programs` (`created_by`), `programs` -> `shifts` (`program_id`), `shifts` -> `signups` (`shift_id`), `shifts` -> `shift_history` (`shift_id`).
- **Many-to-many:** `users` <-> `programs` via `program_memberships`; `users` <-> `shifts` via `signups`.

## Database vs. Application Constraints
- **Database:** `email` uniqueness, valid `role` and `event_type` checks, foreign keys, positive `duration_minutes`/`required_headcount`, unique `(program_id, volunteer_id)` and `(shift_id, volunteer_id)`, and `trg_shift_history_immutable` trigger blocking `UPDATE`/`DELETE` on `shift_history`.
- **Application:** Role permissions, program membership checks before signup, time-window overlap detection, closing only after scheduled end time, and clearing `alert_dismissals` when a `Filled` shift drops back to `Open` or `Partially Filled`.

## Deliberate Denormalisation
- None for `fill_state`: we deliberately chose **not** to store a `fill_state` column on `shifts` so it can never be edited manually or drift out of sync with `signups`. It is always derived from `COUNT(signups)`, `required_headcount`, and `is_closed`.

## What Would Break First at 100x Data
- `GET /api/shifts` and `getDashboardData()` currently aggregate `signups` across all non-archived shifts in a CTE on every request. At 100x shifts, we would add date-range defaults/indexes on `shifts(shift_date)` and cache or pre-aggregate dashboard counts.
- `getUnderstaffedAlertCount()` runs inside `src/app/layout.js` on every coordinator page load; at 100x scale it should be cached briefly or fetched only when needed.
