# Frontend — ULK-KIGALI Hostel Management

React 19 + Vite + Tailwind CSS 4 application.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server on port 5173 |
| `npm run build` | Create production build in `dist/` |
| `npm run preview` | Preview production build |
| `npm test` | Run Vitest component tests |
| `npm run lint` | Run oxlint |

## Environment

Copy `.env.example` to `.env` and configure:

- `VITE_API_BASE_URL` — Express API base URL (default `/api/v1`)
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` — Supabase project credentials (public anon key only; never place a service-role key here)

## Structure

Organized by `layouts/`, `pages/`, `components/`, `features/`, `hooks/`, `context/`, `routes/`, `services/`, `utils/`, `constants/` and `validators/`. API communication is centralized in `src/services/api/client.js`.

## Current status

Phases 1–4: public layout, landing page with live backend health check, 404 page, Axios client with bearer-token injection, Supabase client factory, `AuthProvider`/`useAuth`, React Hook Form + Zod login/register forms, protected student/admin routes and layouts, and component tests.
