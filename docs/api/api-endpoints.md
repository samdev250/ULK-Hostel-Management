# API Endpoints — Implemented

## `GET /api/v1/health`

- Authentication: none
- Authorized roles: public
- Parameters/body: none
- Responses:
  - `200` — `{ success: true, data: { status: "ok"|"degraded", service, version, timestamp, checks: { api, database, supabaseConfigured } } }`
  - `500` — internal error envelope

## `POST /api/v1/auth/register`

- Authentication: none
- Authorized roles: public
- Body: `{ "email": string (email), "password": string (8–128 chars), "fullName": string (2–120 chars) }`
- Responses:
  - `201` — `{ success: true, data: { access_token, refresh_token, expires_at, user, profile } }` or `{ requires_email_confirmation: true, user, profile }`
  - `400` — `VALIDATION_ERROR` or `REGISTRATION_FAILED`
  - `429` — `RATE_LIMITED`

## `POST /api/v1/auth/login`

- Authentication: none
- Authorized roles: public
- Body: `{ "email": string, "password": string }`
- Responses:
  - `200` — `{ success: true, data: { access_token, refresh_token, expires_at, user, profile } }`
  - `400` — `VALIDATION_ERROR`
  - `401` — `INVALID_CREDENTIALS`

## `GET /api/v1/auth/me`

- Authentication: Bearer token required
- Authorized roles: any authenticated user
- Responses:
  - `200` — `{ success: true, data: { user: { id, email, role, fullName, isVerified } } }`
  - `401` — `UNAUTHENTICATED` or `INVALID_TOKEN`
  - `503` — `PROFILE_LOOKUP_FAILED`

## `POST /api/v1/auth/logout`

- Authentication: Bearer token required
- Authorized roles: any authenticated user
- Responses:
  - `200` — `{ success: true, message: "Signed out successfully", data: null }`
  - `401` — `UNAUTHENTICATED` or `INVALID_TOKEN`
