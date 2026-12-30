# Frontend Architecture — Phase 1 Baseline

## Stack

React 19 (JavaScript ES6+), Vite, Tailwind CSS 4, React Router DOM, Axios, Lucide React, React Hook Form, Zod, Supabase JS client, Vitest + Testing Library.

## Organization

- `src/layouts/` — `PublicLayout.jsx` established; `AuthLayout`, `StudentLayout`, `AdminLayout` to be added with their role areas.
- `src/pages/` — grouped as `public/`, `auth/`, `student/`, `admin/`, `errors/`.
- `src/components/` — reusable UI grouped by domain (`common/`, `forms/`, `navigation/`, `dashboard/`, `hostel/`, `booking/`, `accommodation/`, `notifications/`).
- `src/features/` — feature-oriented modules for future domain logic and hooks.
- `src/services/api/` — `client.js` (Axios instance, bearer token injection, normalized errors) and `health.js`.
- `src/services/auth/` — `supabase.js` client factory and access token helper.
- `src/hooks/`, `src/context/`, `src/routes/`, `src/utils/`, `src/constants/`, `src/validators/` — shared cross-cutting code.

## Rules

- All real data comes from the Express API; no fabricated institutional statistics in components.
- Critical business rules remain in the backend; frontend validation is for user feedback only.
- Only the Supabase anon key may appear in frontend environment variables.
