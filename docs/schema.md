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

*(Additional tables for shifts, signups, history, and alerts will be added in upcoming phases.)*

## Relationships
- **One-to-many:** `users` -> `programs` (`programs.created_by` references `users.id`).
- **Many-to-many:** `users` <-> `programs` through `program_memberships`. A volunteer can belong to many programs, and a program can have many volunteer members.

## Database vs. Application Constraints
- **Database:** `email` uniqueness, valid `role` values, foreign keys, and `UNIQUE (program_id, volunteer_id)` are enforced in PostgreSQL.
- **Application:** Role-based visibility (volunteers only seeing programs they belong to), password validation, and email normalization are enforced in the Next.js API routes.

## Deliberate Denormalisation
*(None yet.)*

## What Would Break First at 100x Data
*(To be evaluated once all tables and query patterns are in place.)*
