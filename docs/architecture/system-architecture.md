# System Architecture — Phase 1 Baseline

## Overview

Three-layer architecture for the ULK-KIGALI Student Hostel Discovery, Booking, and Accommodation Allocation Management System:

```text
STUDENT / ADMINISTRATOR
          |
          v
    REACT FRONTEND (Presentation Layer)
          | HTTPS / REST API (/api/v1)
          v
    EXPRESS BACKEND (Application & Business Logic Layer)
          | Supabase JS client (user-scoped JWT / server-only service role)
          v
    SUPABASE (Data Layer: PostgreSQL, Auth, Storage, RLS)
```

## Separation of responsibilities

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Presentation | React, Vite, Tailwind CSS, React Router, Axios, Zod | UI, navigation, forms, validation feedback, API consumption |
| Business logic | Node.js, Express, Zod, Supabase JS | Auth verification, role authorization, business rules, validation, auditing |
| Data | Supabase PostgreSQL, Auth, Storage, RLS | Persistence, constraints, RLS policies, secure functions |

## Established communication contract

- Frontend base URL: `VITE_API_BASE_URL` (default `/api/v1`; Vite proxies `/api` to `http://localhost:4000`).
- Backend prefix: `API_PREFIX` (default `/api/v1`).
- Success response: `{ "success": true, "message": "...", "data": ..., "meta"?: ... }`.
- Error response: `{ "success": false, "error": { "message": "...", "code"?: "...", "details"?: ... } }`.
- Health check: `GET /api/v1/health`.

## Security baseline already implemented

- Helmet security headers, CORS origin allowlist, rate limiting, request size limits.
- Centralized Zod-aware error handler and structured logging.
- `authenticate` middleware verifies Supabase JWTs and resolves identity/role from the `profiles` table, never from client input.
- `authorize` middleware enforces role-based access on the backend.
- `createUserScopedClient(accessToken)` preserves Row Level Security for user-scoped queries; `serviceRoleKey` stays server-side.

## Phase roadmap

1. **Phase 1 (done):** project structure, independent apps, health check, docs, tests.
2. **Phase 2:** full API wiring, Supabase configuration, auth endpoints, protected routes.
3. **Phase 3:** 21-table SQL migrations, constraints, indexes, RLS, ERD, data dictionary, demonstration seed.
4. **Phases 4–7:** authentication, core domain, allocation intelligence, waiting lists, notifications, maintenance, occupancy, inquiries.
5. **Phases 8–9:** analytics/exports, full test suite, deployment.
