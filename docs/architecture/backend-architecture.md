# Backend Architecture — Phase 1 Baseline

## Stack

Node.js (ES modules), Express 4, Supabase JS client, Zod, Helmet, CORS, express-rate-limit, dotenv, `node:test`.

## Request pipeline

```text
Request → Helmet → CORS → JSON parser → /api/v1 rate limiter
        → Route → authenticate / authorize / validateRequest
        → Controller → Service → Supabase (user-scoped) → Response
        → notFound → errorHandler
```

## Established modules

- `src/config/environment.js` — validated environment defaults and optional Supabase settings.
- `src/config/supabase.js` — user-scoped client (anon key + user JWT, RLS active), admin client (service role, server-only), public anon client.
- `src/config/database.js` — database connectivity probe for health checks.
- `src/config/cors.js` — `FRONTEND_URL` comma-separated origin allowlist.
- `src/middlewares/` — `authenticate`, `authorize`, `validateRequest`, `rateLimiter`, `errorHandler`, `notFound`.
- `src/utils/response.js` — `sendSuccess`, `sendError`, `AppError`; `src/utils/logger.js` — structured JSON logs.
- `src/routes/index.js` mounts `health.routes.js`; `src/controllers/health.controller.js` implements `GET /api/v1/health`.

## Conventions

- API versioned under `/api/v1`; feature route files added as each module is implemented.
- Controllers stay thin; business logic belongs in `src/services/`.
- All errors produce the consistent error envelope and appropriate HTTP status.
