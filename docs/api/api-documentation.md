# API Documentation

## Base URL

`/api/v1` (local development: `http://localhost:4000/api/v1`; Vite dev server proxies `/api`).

## Conventions

- JSON request and response bodies.
- Protected endpoints require `Authorization: Bearer <Supabase access token>`.
- Roles are resolved from the `profiles` table by `authenticate`, never from request input.
- Pagination parameters: `page` (>=1, default 1), `limit` (1–100, default 20), `sortBy`, `sortOrder` (`asc`/`desc`).

### Success envelope

```json
{ "success": true, "message": "Success", "data": {}, "meta": {} }
```

### Error envelope

```json
{ "success": false, "error": { "message": "...", "code": "...", "details": {} } }
```

### Status codes

`200` OK, `201` Created, `400` Validation failed, `401` Unauthenticated / invalid token,
`403` Forbidden, `404` Not found, `413` Payload too large, `429` Rate limited, `500` Internal error.

## Implemented endpoint groups

| Group | Path | Status |
| --- | --- | --- |
| Health | `/api/v1/health` | Implemented |
| Auth | `/api/v1/auth` | Implemented |

See [api-endpoints.md](api-endpoints.md) for method-by-method specifications.

## Planned endpoint groups (not yet implemented)

`/students`, `/hostels`, `/rooms`, `/beds`, `/academic-periods`, `/bookings`, `/allocations`,
`/waiting-list`, `/preferences`, `/maintenance`, `/occupancy`, `/inquiries`, `/notifications`,
`/analytics`, `/reports`.
