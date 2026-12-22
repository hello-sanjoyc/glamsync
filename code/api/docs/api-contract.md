# API Contract

Base path: `/api/v1` (configurable via `API_PREFIX`).

## Response envelope

All responses follow a consistent envelope. See `src/common/responses/envelope.ts`.

**Success**

```json
{ "success": true, "data": {}, "meta": { "requestId": "uuid" } }
```

**Paginated success**

```json
{ "success": true, "data": [], "meta": { "page": 1, "limit": 20, "total": 150, "totalPages": 8, "requestId": "uuid" } }
```

**Error**

```json
{ "success": false, "error": { "code": "APPOINTMENT_SLOT_UNAVAILABLE", "message": "...", "details": [] }, "meta": { "requestId": "uuid" } }
```

## Status codes

200 reads · 201 creation · 204 no content · 400 malformed request · 401 unauthenticated · 403 unauthorized · 404 not found/inaccessible · 409 conflict · 422 semantically invalid · 429 rate limited · 500 unexpected error · 503 dependency unavailable.

## OpenAPI documentation

Generated from route schemas via `@fastify/swagger`, served at `/docs` (Swagger UI) with the raw spec at `/docs/json`. Documentation is implemented module-by-module as each module's routes are built; this file is updated as modules land.
