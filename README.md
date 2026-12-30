# ULK Hostel Management

Design and Implementation of a Smart Web-Based Student Hostel Discovery, Booking, and Accommodation Allocation Management System for ULK Kigali and Gisenyi campuses.

Deployment instructions: [Vercel](docs/deployment/vercel.md).

## Current status

**Phases 1–4 — Initialization, architecture, database schema/RLS, and authentication (complete).**

Implemented so far:
- Separate React/Vite + Express applications with root development scripts, environment examples and tests.
- 21-table PostgreSQL migration with constraints, indexes, triggers, booking/allocation integrity guards, RLS policies, and clearly labeled demonstration seed data.
- Supabase authentication wired end-to-end: register/login `/api/v1/auth`, backend JWT verification and role resolution from `profiles`, frontend `AuthContext`, login/register forms with Zod validation, protected student/admin routes and dashboards.

Business modules (hostels, rooms/beds, bookings, allocations, waiting list, maintenance, occupancy, inquiries, analytics/reports) are scheduled for subsequent phases and are not yet implemented.

## Prerequisites

- Node.js >= 20 and npm >= 10
- A Supabase project (for database, auth and storage in later phases)

## Setup

```bash
npm run setup          # copies .env.example files to .env
npm run install:all    # installs root, backend and frontend dependencies
npm run check:env      # verifies structure and credential configuration
```

Fill in `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in `.env`, `backend/.env`, and `frontend/.env` when your Supabase project is available.

## Run locally

```bash
npm run dev            # runs backend (:4000) and frontend (:5173) together
```

Or run each application independently:

```bash
npm run dev:backend    # Express API at http://localhost:4000/api/v1
npm run dev:frontend   # React app at http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:4000`. Visiting `/` shows live backend connectivity status from `GET /api/v1/health`.

## Verify

```bash
curl http://localhost:4000/api/v1/health
npm test               # backend + frontend test suites
npm run lint           # backend syntax check + frontend oxlint
npm run build          # production frontend build
```

## Project structure

```text
ULK-Hostel-Management/
├── frontend/     React + Vite + Tailwind CSS UI
├── backend/      Express REST API (ES modules)
├── supabase/     SQL migrations, functions, seed, config
├── docs/         Architecture, database, API, testing, deployment, user guides
├── scripts/      setup.js and check-environment.js
└── package.json  root development scripts
```

## Documentation

- [System Architecture](docs/architecture/system-architecture.md)
- [Frontend Architecture](docs/architecture/frontend-architecture.md)
- [Backend Architecture](docs/architecture/backend-architecture.md)
- [System Data Flow](docs/architecture/system-data-flow.md)

## License

See [LICENSE](LICENSE).
