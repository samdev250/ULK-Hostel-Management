# Database Design

## Engine and conventions

- Supabase PostgreSQL 15, UUID primary keys via `pgcrypto`.
- All monetary values `numeric(10,2)`; all timestamps `timestamptz` in UTC.
- Referential integrity enforced by foreign keys with explicit `ON DELETE` behavior.
- Every domain state (approval, allocation, occupancy) is stored in its own table so that
  approval never implies a bed is occupied, and actual check-in is recorded independently.

## Migrations

| File | Contents |
| --- | --- |
| `supabase/migrations/20260101000001_initial_schema.sql` | 21 tables, check/unique constraints, partial unique indexes, indexes |
| `supabase/migrations/20260101000002_triggers_and_functions.sql` | `updated_at` triggers, auth user profile creation, role helpers, booking history/transition enforcement, allocation and occupancy guards |
| `supabase/migrations/20260101000003_rls_policies.sql` | RLS enabled on all 21 tables with role- and ownership-scoped policies |
| `supabase/seed.sql` | Clearly labeled demonstration fixtures (not official institutional records) |

## Trust and privilege model

- `public.is_admin()` is a `SECURITY DEFINER` helper reading `profiles.role`.
- `handle_new_auth_user()` assigns the `student` role on registration; roles are never
  elevated from client metadata or request bodies.
- Backend user-scoped Supabase queries use the anon key plus the user's JWT so RLS applies.
- The service-role key is used only on the backend for privileged operations such as audit log writes.

## Integrity guarantees

See [ERD](erd.md) for the diagram and the table of database-enforced business rules, and
[data-dictionary.md](data-dictionary.md) for column-level documentation.

## Applying migrations

Use the Supabase CLI (`supabase db push`) or run the ordered SQL files in the Supabase SQL
Editor against the project database. Apply `seed.sql` only in development/demo environments.
