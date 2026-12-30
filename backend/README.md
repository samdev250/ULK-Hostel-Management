# Backend — ULK-KIGALI Hostel Management

Node.js + Express (ES modules) REST API under `/api/v1`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start with `node --watch` on `PORT` (default 4000) |
| `npm start` | Start production server |
| `npm test` | Run `node:test` unit and integration tests |
| `npm run lint` | Syntax-check entry points |

## Environment

Copy `.env.example` to `.env` and configure Supabase credentials. `SUPABASE_SERVICE_ROLE_KEY` is server-only and must never be exposed to clients.

## Architecture

`Route → Middleware → Controller → Service → Database`

- `src/config/` — environment, Supabase clients, CORS, database connectivity
- `src/middlewares/` — authentication, authorization, validation, rate limiting, error handling
- `src/controllers/` — HTTP request/response handling
- `src/services/` — business logic (added per feature)
- `src/routes/` — `/api/v1` route definitions
- `src/utils/response.js` — consistent JSON response envelopes

## Endpoints available now

- `GET /api/v1/health` — service and database connectivity status (public)
- `POST /api/v1/auth/register` — Supabase sign-up with Zod validation
- `POST /api/v1/auth/login` — Supabase sign-in
- `GET /api/v1/auth/me` — authenticated identity and resolved role
- `POST /api/v1/auth/logout` — revoke session

## Current status

Phases 1–4: server bootstrap, security headers, CORS allowlist, rate limiting, centralized error handling, Supabase user-scoped/admin clients, JWT authentication and role authorization, auth service/controller/routes, and automated unit/integration tests.
