# System Data Flow — Phase 1 Baseline

## Health-check flow (implemented)

```text
Browser (LandingPage / useHealth)
  → healthApi.getHealth() [Axios, VITE_API_BASE_URL=/api/v1]
  → Express GET /api/v1/health
  → checkDatabaseConnection() [Supabase anon client: SELECT id FROM profiles LIMIT 1]
  → { success: true, data: { status, checks: { api, database, supabaseConfigured } } }
  → StatusBanner renders connected / unavailable state
```

When Supabase credentials are not configured, the API still responds with HTTP 200 and `status: "degraded"` so the frontend can clearly report that the database is not configured rather than failing silently.

## Planned authenticated flow (subsequent phases)

```text
Student / Admin → Supabase Auth (sign-up / sign-in)
  → Frontend stores session and sends Authorization: Bearer <access_token>
  → Express authenticate verifies token with Supabase Auth
  → Role and permissions loaded from profiles / database records
  → authorize middleware enforces role access
  → Service applies business rules using a user-scoped Supabase client (RLS active)
  → Response + audit log entry
```
