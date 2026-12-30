# Deploy the full app on Vercel

This repository is configured as one Vercel project with two Vercel Services: the Vite frontend and the Express backend. Vercel routes `/api/*` to the backend and all other paths to the frontend, so the app uses one origin and the API base path `/api/v1`.

## Import the repository

1. In Vercel, choose **Add New → Project** and import `samdev250/ULK-Hostel-Management` from GitHub.
2. Set **Root Directory** to the repository root (`.`). Do not select `frontend/` or `backend/` as the project root.
3. Keep the project configuration in the root `vercel.json`. It defines each service's root directory, explicitly points the backend at `src/app.js`, routes the API before the frontend, and applies frontend-service rewrites only to application routes so static images remain accessible.
4. Add the environment variables below before deploying.

Vercel Services are currently in beta and available on all plans. The top-level routing configuration is in [`vercel.json`](../../vercel.json).

## Environment variables

Add these for Production. Add them for Preview too if you plan to use preview deployments.

| Variable | Value | Used by |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` | Frontend |
| `VITE_SUPABASE_URL` | Your Supabase project URL | Frontend |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/publishable key | Frontend |
| `SUPABASE_URL` | Same Supabase project URL | Backend |
| `SUPABASE_ANON_KEY` | Supabase anon/publishable key | Backend |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Backend only; never prefix with `VITE_` |
| `FRONTEND_URL` | Exact Vercel site origin, such as `https://ulk-hostel.vercel.app` | Backend CORS |
| `API_PREFIX` | `/api/v1` | Backend |
| `NODE_ENV` | `production` | Backend |

Use the project URL and keys from Supabase **Project Settings → API**. The service role key must stay server side. Since the frontend and API share one Vercel origin, `VITE_API_BASE_URL=/api/v1` routes browser API calls through the root Vercel configuration.

After the first deployment, if Vercel assigns a different domain than the one entered for `FRONTEND_URL`, update that variable to the deployed origin and redeploy.

## Supabase URL configuration

In Supabase **Authentication → URL Configuration**, set the **Site URL** to the Vercel production URL and add it to the redirect URLs. If you use a custom domain, update both Supabase and `FRONTEND_URL` to that domain.

## Verify deployment

- Open `https://<your-project>.vercel.app/api/v1/health` and confirm the API and database report connected.
- Open the Vercel project root URL and directly load `/login`, `/admin`, and `/student/hostels`.
- Sign in and confirm the dashboard's API requests succeed.
