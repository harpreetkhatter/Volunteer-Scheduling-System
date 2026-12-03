# Schema

## Tables

### `users`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Auto-incrementing user ID |
| `name` | `TEXT` | `NOT NULL` | Display name |
| `email` | `TEXT` | `NOT NULL`, `UNIQUE` | Lowercased login email |
| `password_hash` | `TEXT` | `NOT NULL` | Bcrypt password hash |
| `role` | `TEXT` | `NOT NULL`, `CHECK (role IN ('coordinator', 'volunteer'))` | User role |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Account creation time |

### `programs`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Program ID |
| `name` | `TEXT` | `NOT NULL` | Program name |
| `description` | `TEXT` | `NOT NULL`, `DEFAULT ''` | Program details |
| `is_archived` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | Soft-archive flag |
| `created_by` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | Coordinator who created it |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Creation timestamp |

### `program_memberships`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Membership ID |
| `program_id` | `INTEGER` | `NOT NULL`, `REFERENCES programs(id) ON DELETE CASCADE` | Program reference |
| `volunteer_id` | `INTEGER` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | Volunteer reference |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | When volunteer was added |
| — | — | `UNIQUE (program_id, volunteer_id)` | Prevents duplicate membership |

### `shifts`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Shift ID |
| `program_id` | `INTEGER` | `NOT NULL`, `REFERENCES programs(id) ON DELETE CASCADE` | Owning program |
| `shift_date` | `DATE` | `NOT NULL` | Calendar date |
| `start_time` | `TIME` | `NOT NULL` | Local start time |
| `duration_minutes` | `INTEGER` | `NOT NULL`, `CHECK (duration_minutes > 0)` | Length in minutes |
| `location` | `TEXT` | `NOT NULL` | Shift venue |
| `required_headcount` | `INTEGER` | `NOT NULL`, `CHECK (required_headcount > 0)` | Target volunteer count |
| `is_closed` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | Closed lock flag |
| `closed_at` | `TIMESTAMPTZ` | nullable | When shift was closed |
| `created_by` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | Coordinator who created it |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Creation timestamp |

### `signups`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Signup ID |
| `shift_id` | `INTEGER` | `NOT NULL`, `REFERENCES shifts(id) ON DELETE CASCADE` | Signed-up shift |
| `volunteer_id` | `INTEGER` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | Volunteer assigned |
| `created_by` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | Who created the signup (volunteer or coordinator) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Signup timestamp |
| — | — | `UNIQUE (shift_id, volunteer_id)` | Prevents duplicate signups for the same shift |

### `shift_history`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `SERIAL` | `PRIMARY KEY` | Event ID |
| `shift_id` | `INTEGER` | `NOT NULL`, `REFERENCES shifts(id) ON DELETE CASCADE` | Related shift |
| `event_type` | `TEXT` | `NOT NULL`, `CHECK (...)` | `created`, `signup`, `cancellation`, `fill_state_change`, or `note` |
| `actor_id` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | User who triggered the event |
| `target_user_id` | `INTEGER` | nullable, `REFERENCES users(id)` | Volunteer affected by signup/cancellation |
| `old_state` | `TEXT` | nullable | Previous fill state |
| `new_state` | `TEXT` | nullable | New fill state |
| `note` | `TEXT` | nullable | Coordinator note |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Event timestamp |

*(Protected by `trg_shift_history_immutable` trigger blocking `UPDATE` and `DELETE`.)*

### `alert_dismissals`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `shift_id` | `INTEGER` | `PRIMARY KEY`, `REFERENCES shifts(id) ON DELETE CASCADE` | Dismissed shift |
| `dismissed_by` | `INTEGER` | `NOT NULL`, `REFERENCES users(id)` | Coordinator who dismissed it |
| `dismissed_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Dismissal time |

## Relationships
- **One-to-many:** `users` -> `programs` (`programs.created_by` references `users.id`).
- **One-to-many:** `programs` -> `shifts` (`shifts.program_id` references `programs.id`).
- **One-to-many:** `shifts` -> `signups` (`signups.shift_id` references `shifts.id`).
- **Many-to-many:** `users` <-> `programs` through `program_memberships`. A volunteer can belong to many programs, and a program can have many volunteer members.
- **Many-to-many:** `users` <-> `shifts` through `signups`.

## Database vs. Application Constraints
- **Database:** `email` uniqueness, valid `role` values, foreign keys, and `UNIQUE (program_id, volunteer_id)` are enforced in PostgreSQL.
- **Application:** Role-based visibility (volunteers only seeing programs they belong to), password validation, and email normalization are enforced in the Next.js API routes.

## Deliberate Denormalisation
*(None yet.)*

## What Would Break First at 100x Data
*(To be evaluated once all tables and query patterns are in place.)*
