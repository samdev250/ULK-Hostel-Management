# Test Plan

## Current automated suites

Run from the repository root with `npm test`.

### Backend (`node:test`)

- `tests/unit/response.test.js` — success/error envelopes and `AppError`.
- `tests/integration/health.test.js` — `GET /api/v1/health` and structured 404.
- `tests/integration/auth.test.js` — registration validation, unauthenticated `/auth/me`, malformed auth headers.

### Frontend (Vitest + Testing Library)

- `src/App.test.jsx` — public landing page with backend status, 404 route.
- `src/routes/ProtectedRoute.test.jsx` — unauthenticated redirect, role enforcement, authorized access.

## Test procedures

1. `npm run install:all`
2. `npm test`
3. `npm run lint`
4. `npm run build` (frontend production bundle)
5. `npm run check:env`

## Planned coverage for business phases

- Duplicate active booking prevention (unique partial index + service checks).
- Double bed allocation prevention (unique active bed index + trigger).
- Status transition enforcement and history recording.
- Semester eligibility and application window checks.
- Waiting-list priority and vacancy offer logic.
- RLS enforcement for cross-student data access and unauthorized role escalation.
- Database integration tests against a disposable Supabase project.
