# GlamSync API Reference — Mobile App (Makeup Artists)

This reference covers every endpoint relevant to the GlamSync mobile app. The
mobile app is for **Makeup Artists / studio staff only** — there is no
public, client-facing booking surface in this app (that scope was
deliberately dropped), so public-booking and server-to-server webhook routes
are not documented here.

## Base URL & conventions

- **Base path**: `{API_HOST}/api/v1` (the `/api/v1` prefix is configurable
  server-side via `API_PREFIX`, but this is the default and current value).
- **Content type**: `application/json` for all request/response bodies
  unless noted otherwise (one exception: the invoice "PDF" endpoint returns
  HTML).
- **Response envelope** — every endpoint responds with one of:
  ```json
  { "success": true, "data": { ... }, "meta": { "requestId": "uuid" } }
  ```
  ```json
  { "success": true, "data": [ ... ], "meta": { "requestId": "uuid", "page": 1, "limit": 20, "total": 57, "totalPages": 3 } }
  ```
  (paginated list endpoints)
  ```json
  { "success": false, "error": { "code": "SOME_ERROR_CODE", "message": "Human readable message", "details": [] }, "meta": { "requestId": "uuid" } }
  ```
  Every example below shows only the `data` contents for brevity — wrap it
  in the envelope above when parsing responses. A `message` field is also
  sometimes present alongside `data` on success.
- **Pagination query params** (where supported): `page` (int, default 1),
  `limit` (int, default varies by endpoint, server-capped).
- **Money fields**: unless explicitly noted otherwise, all amount fields are
  **integer minor units** — paise for INR (e.g. ₹1,500.00 is `150000`).
  One deliberate exception: `POST /invoices`'s `items[].rate` is a **decimal
  major-unit** amount (rupees), while everything else on that same endpoint
  (`discountMinor`, and all response amounts) is minor units — see the
  Payments section.
- **Dates/times**: ISO 8601 datetimes in UTC (e.g.
  `"2026-01-15T10:00:00.000Z"`) unless a field name says otherwise (e.g.
  `slotStartTime: "08:00"`, plain `YYYY-MM-DD` dates for date-only fields).
  Convert to the business's `timezone` for local display.

## Authentication model

- **Access token**: JWT, 12-hour TTL. Send as `Authorization: Bearer <accessToken>`.
- **Refresh token**: opaque string, 30-day TTL, **strictly single-use**.
  Every call to `POST /auth/refresh` returns a brand-new refresh token that
  must immediately replace the stored one. Reusing a spent refresh token
  triggers `SESSION_REUSE_DETECTED` and revokes the *entire session family*
  (every device under that lineage), forcing a full re-login everywhere.
  **The mobile client must single-flight refresh calls** — if multiple
  concurrent 401s all try to refresh at once, serialize them behind one
  shared in-flight refresh promise, exactly as the web client does.
- **Tenant context**: almost every business-scoped route additionally
  requires an `x-business-id: <uuid>` header, identifying which business the
  authenticated user is acting as. Discover available businesses via
  `GET /me/businesses` right after login/register.
- **Permissions**: some tenant-scoped routes require a specific permission
  code (checked against the caller's role in that business) — noted per
  endpoint below as e.g. `permission: appointments.manage`. A `business_owner`
  role has every permission; staff roles may be scoped down by the owner.

---

## 1. Authentication

### POST /auth/register
**Auth**: none
**Rate limit**: 10 requests / 10 minutes per IP
**Request body**:
```json
{
  "fullName": "Priya Sharma",
  "email": "priya@example.com",
  "phone": "+919876543210",
  "password": "SecurePass123",
  "business": {
    "name": "Priya's Makeup Studio",
    "businessType": "salon",
    "timezone": "Asia/Kolkata",
    "currency": "INR"
  }
}
```
`phone` and the entire `business` object are optional (`businessType` /
`timezone` / `currency` default server-side if `business` is present but
these sub-fields are omitted). `password`: 8–128 chars. If `business` is
omitted, the account is created with no business/membership — **the mobile
client should always send `business`**, since there's no other way to
create one later via this endpoint.

**Response (success)** — `201`:
```json
{
  "user": { "id": "uuid", "fullName": "...", "email": "...", "phone": "...", "googleId": null, "avatarUrl": null, "emailVerifiedAt": null, "phoneVerifiedAt": null, "status": "active", "lastLoginAt": null, "createdAt": "...", "updatedAt": "..." },
  "tokens": { "accessToken": "jwt", "refreshToken": "opaque-token", "sessionId": "uuid", "expiresInSeconds": 43200 }
}
```
Message: `"Account created successfully"`. Note the response does **not**
include the created business/membership — call `GET /me/businesses`
immediately after to get `businessId`.

**Response (error)**: `DUPLICATE_EMAIL` (409) if the email is already
registered.

---

### POST /auth/login
**Auth**: none
**Rate limit**: 10 requests / 5 minutes per IP
**Request body**:
```json
{ "email": "priya@example.com", "password": "SecurePass123" }
```
**Response (success)** — `200`: same shape as register (`{ user, tokens }`),
message `"Login successful"`.
**Response (error)**: `INVALID_CREDENTIALS` (401).
**Notes**: Call `GET /me/businesses` after login to get `businessId`.

---

### POST /auth/refresh
**Auth**: none (the refresh token is the credential)
**Rate limit**: 30 requests / 5 minutes per IP
**Request body**:
```json
{ "refreshToken": "opaque-token-from-login" }
```
**Response (success)** — `200`:
```json
{ "tokens": { "accessToken": "jwt", "refreshToken": "new-opaque-token", "sessionId": "uuid", "expiresInSeconds": 43200 } }
```
**Response (error)**: `TOKEN_INVALID` / `TOKEN_EXPIRED` (401) for an
expired/malformed token; `SESSION_REUSE_DETECTED` (401) if this exact token
was already used — revokes the whole session family, forcing a full
re-login.
**Notes**: See "Authentication model" above — single-flight this call.

---

### POST /auth/logout
**Auth**: Bearer access token
**Request body**:
```json
{ "refreshToken": "current-opaque-token" }
```
**Response (success)**: `204 No Content`.
**Notes**: Revokes only the current session (tied to the access token's
session, regardless of the body — still send the current refresh token for
schema validity).

### POST /auth/logout-all
**Auth**: Bearer access token
**Request body**: none
**Response (success)**: `204 No Content` — revokes every session across all
devices ("sign out everywhere").

---

### GET /auth/me
**Auth**: Bearer access token
**Response (success)** — `200`:
```json
{ "id": "uuid", "fullName": "...", "email": "...", "phone": "...", "googleId": null, "avatarUrl": null, "emailVerifiedAt": "...", "phoneVerifiedAt": null, "status": "active", "lastLoginAt": "...", "createdAt": "...", "updatedAt": "..." }
```
**Response (error)**: `USER_NOT_FOUND` (404).
**Notes**: No `x-business-id` needed. Does not include business/membership
info — use `GET /me/businesses`.

---

### GET /auth/sessions
**Auth**: Bearer access token
**Response (success)** — `200`:
```json
[ { "id": "uuid", "deviceName": "iPhone 15", "ipAddress": "1.2.3.4", "userAgent": "...", "createdAt": "...", "expiresAt": "...", "current": true } ]
```
**Notes**: `current: true` marks the session of the token used for this
call. `deviceName` comes from an optional `x-device-name` request header —
send it on register/login/refresh/Google sign-in calls so this list is
meaningful (e.g. send the device model).

### DELETE /auth/sessions/:id
**Auth**: Bearer access token
**Response (success)**: `204 No Content` — revokes that one session (e.g.
remote-logout another device).

---

### POST /auth/forgot-password
**Auth**: none · **Rate limit**: 5 / 15 min per IP
**Request body**: `{ "email": "priya@example.com" }`
**Response (success)** — `200`: `data: null`, message
`"If the account exists, a reset link has been sent"` (always returned
regardless of whether the email exists, to prevent account enumeration).
**Notes**: The reset link emailed points at a **web** URL, not a mobile deep
link — if in-app password reset is wanted, the mobile app needs its own
screen for collecting/submitting the token (no mobile-specific deep-link
scheme exists today).

### POST /auth/reset-password
**Auth**: none · **Rate limit**: 10 / 15 min per IP
**Request body**: `{ "token": "token-from-email-link", "password": "NewSecurePass123" }`
**Response (success)** — `200`: `data: null`, message
`"Password reset successfully"`.
**Response (error)**: generic invalid/expired-token error (no dedicated code).

### POST /auth/verify-email
**Auth**: none · **Rate limit**: 10 / 15 min per IP
**Request body**: `{ "token": "token-from-verification-email" }`
**Response (success)** — `200`: `data: null`, message
`"Email verified successfully"`.

### POST /auth/resend-verification
**Auth**: none · **Rate limit**: 5 / 15 min per IP
**Request body**: `{ "email": "priya@example.com" }`
**Response (success)** — `200`: `data: null`, message
`"If the account exists, a verification email has been sent"`.

---

### POST /auth/change-password
**Auth**: Bearer access token only (no `x-business-id` — account-level)
**Request body**:
```json
{ "currentPassword": "OldPass123", "newPassword": "NewPass456" }
```
`newPassword`: 8–128 chars.
**Response (success)**: `{ "changed": true }`, message
`"Password changed successfully"`.
**Response (error)**: `NO_PASSWORD` (400) — account uses Google sign-in and
has no password set (must use "Forgot password" instead);
`WRONG_PASSWORD` (400) — current password incorrect.

---

### POST /auth/google/credential — ✅ use this for mobile Google sign-in
**Auth**: none · **Rate limit**: 20 / 5 min per IP
**Request body**:
```json
{ "idToken": "google-issued-id-token", "businessName": "Priya's Makeup Studio" }
```
`idToken` is a Google Sign-In ID token (JWT) obtained client-side via a
native Google Sign-In SDK. `businessName` optional — if provided, creates a
business the same way `register`'s `business.name` does.
**Response (success)**: `201` (new account) or `200` (existing Google-linked
account) — same `{ user, tokens }` shape as register/login.
**Notes**: Although labeled "legacy" in the codebase, this is **the only
Google auth flow usable from a native mobile app** — obtain `idToken` via a
Google Sign-In SDK and POST it here directly.

### GET /auth/google / GET /auth/google/callback — ⚠️ not usable from mobile as-is
These implement a **browser-redirect OAuth flow**: `GET /auth/google`
302-redirects to Google's consent screen and sets a CSRF cookie; after
consent, Google redirects to `GET /auth/google/callback`, which itself
redirects the browser to a **web** URL
(`{APP_URL}/auth/callback?token=...&refreshToken=...`) carrying tokens as
query params. This assumes a full browser with cookies and a web page to
catch the final redirect. **Do not use this from the mobile app** — use
`POST /auth/google/credential` instead.

---

## 2. Current user & business membership

### GET /me/businesses
**Auth**: Bearer access token
**Response (success)** — `200`:
```json
[ { "businessId": "uuid", "businessName": "Priya's Makeup Studio", "businessSlug": "priyas-makeup-studio", "logoUrl": null, "role": "business_owner", "membershipStatus": "active" } ]
```
**Notes**: Call immediately after register/login to discover usable
`businessId`(s). Most users have exactly one. `role` is useful for
client-side permission gating. No `x-business-id` header needed for this
call itself.

### POST /me/select-business
**Auth**: Bearer access token
**Request body**: `{ "businessId": "uuid-from-me-businesses" }`
**Response (success)** — `200`:
```json
{ "businessId": "uuid" }
```
message: `"Use this businessId as the x-business-id header on subsequent requests"`.
**Response (error)**: `BUSINESS_ACCESS_DENIED` (403) if the user has no
active membership on that business.
**Notes**: This is purely a **validation check** — it sets no server-side
session state. Store `businessId` locally and attach it as the
`x-business-id` header yourself on every subsequent tenant-scoped request.

---

## 3. Onboarding

### POST /onboarding/start
**Auth**: Bearer access token only (no business yet — this creates one)
**Rate limit**: 5 / 10 min per client
**Request body**:
```json
{
  "businessName": "Glow Studio",
  "ownerName": "Priya Sharma",
  "phone": "+919876543210",
  "address": "123 MG Road",
  "city": "Bengaluru",
  "state": "Karnataka",
  "countryId": "uuid",
  "postalCode": "560001"
}
```
Only `businessName` (2–150 chars) required.
**Response (success)** — `201`:
```json
{ "businessId": "uuid", "slug": "glow-studio-x7k2" }
```
message: `"Business created successfully"`.
**Response (error)**: `ROLE_SEED_MISSING` (500) — server seed-data problem,
not a client error.
**Notes**: Creates the business, makes the caller its owner (membership +
staff row), auto-generates a unique slug, fires a welcome email
(fire-and-forget). Use the returned `businessId` as `x-business-id` on all
later requests.

### GET /onboarding/status
**Auth**: Bearer + `x-business-id`
**Response (success)**:
```json
{
  "businessId": "uuid", "businessName": "Glow Studio",
  "onboardingCompletedAt": null,
  "steps": { "business": false, "services": false, "availability": false },
  "phone": null, "address": null, "city": null, "state": null,
  "postalCode": null, "countryId": null
}
```
**Notes**: ⚠️ `steps.availability` is hard-coded `false` always — not
actually tracked.

### PATCH /onboarding/business
**Auth**: Bearer + `x-business-id`
**Request body** (all optional — partial update):
```json
{
  "businessType": "freelance", "email": "owner@example.com",
  "phone": "+919876543210", "description": "Bridal and editorial makeup artist.",
  "address": "123 MG Road", "city": "Bengaluru", "state": "Karnataka",
  "countryId": "uuid", "postalCode": "560001",
  "timezone": "Asia/Kolkata", "currency": "INR"
}
```
**Response (success)**: the updated `Business` object (see
`GET /settings/business` below for the full shape).
**Notes**: Despite its path, this is the **actual business-profile edit
endpoint** — reused post-onboarding for ordinary profile edits in
Settings → Business Profile. There is no separate `PATCH /settings/business`.

### PATCH /onboarding/services
**Auth**: Bearer + `x-business-id`
**Request body**:
```json
{ "services": [ { "name": "Bridal Makeup", "durationMinutes": 120, "priceMinor": 500000 } ] }
```
At least 1 entry required.
**Response (success)**: created service rows (see Services section),
message `"Services updated"`.

### PATCH /onboarding/availability
**Auth**: Bearer + `x-business-id`
**Request body**:
```json
{ "workingHours": [ { "weekday": 1, "startLocalTime": "09:00", "endLocalTime": "18:00" } ] }
```
`weekday`: 0 (Sunday) – 6 (Saturday). At least 1 entry required.
**Response (success)**: message `"Availability updated"`. (Does **not**
update `onboarding/status`'s `steps.availability` — see note above.)

### POST /onboarding/complete
**Auth**: Bearer + `x-business-id`
**Request body**: none
**Response (success)**: the updated `Business` object with
`onboardingCompletedAt` now set, message `"Onboarding complete"`.

---

## 4. Clients

### POST /clients
**Auth**: Bearer + `x-business-id` · permission `clients.manage`
**Request body** (only `fullName` required):
```json
{
  "fullName": "Priya Sharma", "email": "priya@example.com",
  "phone": "+919876543210", "countryCode": "IN",
  "addressLine1": "12 MG Road", "city": "Bengaluru", "state": "Karnataka",
  "postalCode": "560001", "dateOfBirth": "1995-04-12",
  "anniversaryDate": "2020-11-02", "gender": "female",
  "preferredContactChannel": "whatsapp", "notes": "Prefers matte finish",
  "preferences": { "skinType": "oily" }, "allergies": "None known",
  "tags": ["vip", "bridal"]
}
```
**Response (success)** — `201`: full client row (shape below).
**Response (error)**: `409 CONFLICT` if `phone` already exists for another
client in this business (normalized server-side before the check).

### GET /clients
**Auth**: Bearer + `x-business-id` · permission `clients.view`
**Query params**: `page`, `limit`, `search` (string, max 150), `tag`
(string, max 50), `segment` (`vip`|`new`|`returning`|`inactive` — ⚠️
**accepted but currently ignored**, no filtering effect).
**Response (success)**: paginated array of client rows.

### GET /clients/:id
**Auth**: Bearer + `x-business-id` · permission `clients.view`
**Response (success)**:
```json
{
  "id": "uuid", "businessId": "uuid", "fullName": "string", "email": "string|null",
  "normalizedPhone": "string|null", "countryCode": "string|null", "addressLine1": "string|null",
  "city": "string|null", "state": "string|null", "postalCode": "string|null",
  "dateOfBirth": "date|null", "anniversaryDate": "date|null", "gender": "string|null",
  "preferredContactChannel": "string|null", "marketingConsentStatus": "string|null",
  "marketingConsentAt": "timestamp|null", "notes": "string|null", "preferences": {},
  "allergies": "string|null", "tags": ["string"], "status": "active|inactive",
  "createdAt": "timestamp", "updatedAt": "timestamp", "deletedAt": "timestamp|null"
}
```
**Response (error)**: `404 CLIENT_NOT_FOUND`.

### PATCH /clients/:id
**Auth**: Bearer + `x-business-id` · permission `clients.manage`
**Request body**: any subset of the create fields.
**Response (success)**: updated client row.
**Response (error)**: `404 CLIENT_NOT_FOUND`, `409 CONFLICT` (phone
collision).

### DELETE /clients/:id
**Auth**: Bearer + `x-business-id` · permission `clients.manage`
**Response (success)**: `204 No Content` — **soft delete** (`deletedAt` set).

### GET /clients/:id/statistics
**Auth**: Bearer + `x-business-id` · permission `clients.view`
**Response (success)**:
```json
{ "totalBookings": 12, "completedBookings": 9, "lifetimeSpendMinor": 450000, "lastVisitAt": "2026-11-20T10:00:00Z|null" }
```
`lifetimeSpendMinor` only sums `captured`-status payments.

### GET /clients/:id/appointments
**Auth**: Bearer + `x-business-id` · permission `clients.view`
**Response (success)** — array, newest first, **not paginated**:
```json
[ { "id": "uuid", "appointmentNumber": "string", "startAt": "timestamp", "status": "string", "totalMinor": 150000, "currency": "INR", "paymentStatus": "string", "primaryServiceName": "string|null" } ]
```
**Response (error)**: `404 CLIENT_NOT_FOUND`.

### GET /clients/:id/payments
**Auth**: Bearer + `x-business-id` · permission `clients.view`
**Response (success)**: full payment rows for this client, newest first,
**not paginated**.
**Response (error)**: `404 CLIENT_NOT_FOUND`.

### GET /clients/:id/communication-history
**Auth**: Bearer + `x-business-id` · permission `clients.view`
**Response (success)**: `data: []` — ⚠️ **always empty; this is a stub**,
pending a future messaging module. Not implemented yet.

---

## 5. Services & Packages

### POST /services
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Request body** (required: `name`, `durationMinutes` 1–1440,
`priceMinor` ≥ 0):
```json
{
  "categoryId": "uuid", "name": "Bridal Makeup",
  "description": "Full bridal look with trial", "durationMinutes": 120,
  "bufferBeforeMinutes": 15, "bufferAfterMinutes": 15,
  "priceMinor": 1500000, "salePriceMinor": 1300000,
  "imageUrl": "https://example.com/img.jpg",
  "isFeatured": true, "onlineBookable": false
}
```
**Response (success)** — `201`: created service row (shape below).

### GET /services
**Auth**: Bearer + `x-business-id` (any tenant member)
**Query params**: `page`, `limit`, `categoryId` (uuid), `isActive` (bool),
`includeDeleted` (bool), `search` (string, max 150)
**Response (success)** — paginated rows:
```json
{ "id":"uuid","businessId":"uuid","categoryId":"uuid|null","name":"string","slug":"string","description":"string|null","durationMinutes":120,"bufferBeforeMinutes":0,"bufferAfterMinutes":0,"priceMinor":1500000,"salePriceMinor":null,"imageUrl":"string|null","isActive":true,"isFeatured":false,"onlineBookable":true,"createdAt":"timestamp","updatedAt":"timestamp","deletedAt":null }
```

### GET /services/:id
**Auth**: Bearer + `x-business-id` (any tenant member)
**Response (success)**: single service row (shape above).

### PATCH /services/:id
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Request body**: partial of the create body.
**Response (success)**: updated service row.

### PATCH /services/:id/status
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Request body**: `{ "isActive": true }` (required)
**Response (success)**: updated service row; message
"Service activated"/"Service deactivated".

### DELETE /services/:id
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Response (success)**: `200`, `data: null`, message `"Service deleted"`
(⚠️ note: `200` + null body here, unlike most other deletes which return
`204`). Soft delete (`deletedAt` set).

### POST /services/:id/restore
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Response (success)**: restored service row.
**Response (error)**: `404 SERVICE_NOT_FOUND`.

### GET /service-categories
**Auth**: Bearer + `x-business-id` (any tenant member)
**Response (success)**: array of `{ id, businessId, name, sortOrder, status }` — not paginated.

### POST /service-categories
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Request body**: `{ "name": "Bridal", "sortOrder": 1 }` (only `name` required).
**Response (success)** — `201`: created category.

### PUT /services/:id/staff
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Request body**: `{ "staffIds": ["uuid", "uuid"] }`
**Response (success)**: `{ "staffIds": [...] }` (echo) — this is a **full
replace** of the assignment set, not incremental.

### GET /services/:id/staff
**Auth**: Bearer + `x-business-id` (any tenant member)
**Response (success)**: `{ "staffIds": ["uuid", ...] }`.

---

### POST /packages
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Request body** (required: `name`, `priceMinor`, `items` min 1):
```json
{
  "name": "Bridal Combo", "description": "Bridal + engagement look",
  "priceMinor": 2500000, "salePriceMinor": 2200000, "validityDays": 365,
  "imageUrl": "https://example.com/pkg.jpg",
  "items": [ { "serviceId": "uuid", "quantity": 1, "sortOrder": 0 } ]
}
```
`items[].quantity` defaults to 1.
**Response (success)** — `201`: created package (with items).

### GET /packages
**Auth**: Bearer + `x-business-id` (any tenant member)
**Query params**: `page`, `limit`, `isActive` (bool)
**Response (success)** — paginated rows:
```json
{ "id":"uuid","businessId":"uuid","name":"string","slug":"string","description":"string|null","priceMinor":2500000,"salePriceMinor":null,"validityDays":365,"imageUrl":"string|null","isActive":true,"createdAt":"timestamp","updatedAt":"timestamp" }
```

### GET /packages/:id
**Auth**: Bearer + `x-business-id` (any tenant member)
**Response (success)**: single package row (shape above).

### PATCH /packages/:id
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Request body**: partial of the create body.
**Response (success)**: updated package row.

### DELETE /packages/:id
**Auth**: Bearer + `x-business-id` · permission `services.manage`
**Response (success)**: `204 No Content`.
**Response (error)**: `404 PACKAGE_NOT_FOUND`.

---

## 6. Staff

### POST /staff
**Auth**: Bearer + `x-business-id` · permission `staff.manage`
**Request body** (only `displayName` required):
```json
{ "displayName": "Anita Rao", "email": "anita@example.com", "phone": "+919000000000", "designation": "Senior Artist", "avatarUrl": "https://example.com/a.jpg", "bio": "10 years experience", "isBookable": true }
```
**Response (success)** — `201`: created staff row (shape below).

### GET /staff
**Auth**: Bearer + `x-business-id` (any tenant member)
**Response (success)**: array (not paginated):
```json
{ "id":"uuid","businessId":"uuid","userId":"uuid|null","displayName":"string","email":"string|null","phone":"string|null","designation":"string|null","avatarUrl":"string|null","bio":"string|null","isBookable":true,"status":"active|inactive","createdAt":"timestamp","updatedAt":"timestamp" }
```

### GET /staff/:id
**Auth**: Bearer + `x-business-id` (any tenant member)
**Response (success)**: single staff row (shape above).

### PATCH /staff/:id
**Auth**: Bearer + `x-business-id` · permission `staff.manage`
**Request body**: partial of create fields, plus optional
`status: "active"|"inactive"`.
**Response (success)**: updated staff row.

### DELETE /staff/:id
**Auth**: Bearer + `x-business-id` · permission `staff.manage`
**Response (success)**: `204 No Content`.

### GET /staff/:id/working-hours
**Auth**: Bearer + `x-business-id` (any tenant member)
**Response (success)**: array of
`{ id, businessId, staffId, weekday (0-6), startLocalTime ("HH:MM:SS"), endLocalTime, effectiveFrom (date|null), effectiveUntil (date|null) }`.

### PUT /staff/:id/working-hours
**Auth**: Bearer + `x-business-id` · permission `staff.manage`
**Request body**:
```json
{ "workingHours": [ { "weekday": 1, "startLocalTime": "09:00", "endLocalTime": "18:00", "effectiveFrom": "2026-01-01", "effectiveUntil": "2026-12-31" } ] }
```
`effectiveFrom`/`effectiveUntil` optional.
**Response (success)**: the new full set of working-hour rows (**full
replace**, not incremental).

### GET /staff/:id/breaks
**Auth**: Bearer + `x-business-id` (any tenant member)
**Response (success)**: array of `{ id, businessId, staffId, weekday, startLocalTime, endLocalTime }`.

### PUT /staff/:id/breaks
**Auth**: Bearer + `x-business-id` · permission `staff.manage`
**Request body**: `{ "breaks": [ { "weekday": 1, "startLocalTime": "13:00", "endLocalTime": "14:00" } ] }`
**Response (success)**: new full set of break rows (**full replace**).

### GET /staff/:id/time-off
**Auth**: Bearer + `x-business-id` (any tenant member)
**Response (success)**: array of
`{ id, businessId, staffId, startsAt (timestamp), endsAt (timestamp), reason (string|null), status ("approved" default) }`.

### POST /staff/:id/time-off
**Auth**: Bearer + `x-business-id` · permission `staff.manage`
**Request body**:
```json
{ "startsAt": "2026-12-25T00:00:00Z", "endsAt": "2026-12-26T00:00:00Z", "reason": "Festival holiday" }
```
`startsAt`/`endsAt` are full ISO datetimes. `reason` optional.
**Response (success)** — `201`: created time-off row.

### DELETE /staff/:id/time-off/:timeOffId
**Auth**: Bearer + `x-business-id` · permission `staff.manage`
**Response (success)**: `204 No Content`.

---

## 7. Appointments

### POST /appointments
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Request body**:
```json
{
  "clientId": "uuid",
  "startAt": "2026-01-15T10:00:00.000Z",
  "items": [ { "serviceId": "uuid", "quantity": 1, "staffId": "uuid" } ],
  "location": "optional, max 500 chars",
  "customerNotes": "optional, max 2000 chars",
  "internalNotes": "optional, max 2000 chars",
  "source": "dashboard | public | walk_in (optional)",
  "couponCode": "optional, max 50 chars"
}
```
Each item needs exactly one of `serviceId` or `packageId` (not both, not
neither). `quantity` defaults to 1. `staffId` optional per item.
**Response (success)** — `201`:
```json
{
  "id": "uuid", "businessId": "uuid", "appointmentNumber": "string",
  "clientId": "uuid", "startAt": "ISO 8601", "endAt": "ISO 8601",
  "businessTimezone": "Asia/Kolkata", "status": "pending", "source": "dashboard",
  "currency": "INR", "subtotalMinor": 150000, "discountMinor": 0,
  "taxMinor": 0, "totalMinor": 150000, "paymentStatus": "unpaid",
  "location": null, "customerNotes": null, "internalNotes": null,
  "cancellationReason": null, "cancelledAt": null, "completedAt": null,
  "googleCalendarEventId": null, "createdBy": "uuid",
  "createdAt": "ISO 8601", "updatedAt": "ISO 8601", "version": 1
}
```
**Response (error)**: `BUSINESS_NOT_FOUND`, `CLIENT_NOT_FOUND`;
`VALIDATION_ERROR` if `startAt` is unparseable or more than 60s in the past;
`APPOINTMENT_SLOT_UNAVAILABLE` (409) if the staff/time slot was taken by a
concurrent booking — retry with a different slot, don't just resend.
**Notes**:
- Supports idempotency: send an `Idempotency-Key` header to safely retry on
  network failure — a repeat with the same key returns the original `201`
  rather than duplicating.
- Always created with status `pending` (never auto-confirmed).
- ⚠️ **There is no `force`/override flag in this API.** The web dashboard's
  booking-preference soft-guard warnings (lead time, max advance days, slot
  hours, cancellation window) are enforced **entirely client-side** in the
  web app — this endpoint neither rejects nor warns about them. If the
  mobile app wants the same UX, it must implement the same client-side
  checks itself, reading the thresholds from `GET /settings/booking`.
- On success, an async (fire-and-forget) outbox event may create a Google
  Calendar event if Calendar is connected — never blocks or affects this
  response.

### GET /appointments
**Auth**: Bearer + `x-business-id` · permission `appointments.view`
**Query params**: `page`, `limit`, `status`
(`pending`|`confirmed`|`checked_in`|`in_progress`|`completed`|`cancelled`|`no_show`),
`staffId` (uuid), `serviceId` (uuid), `clientId` (uuid), `paymentStatus`
(string), `dateFrom`/`dateTo` (ISO datetime), `keyword` (string, max 150 —
free-text search)
**Response (success)**: paginated; each row is an Appointment (shape above)
plus `clientName: string` and `primaryServiceName: string | null`.

### GET /appointments/:id
**Auth**: Bearer + `x-business-id` · permission `appointments.view`
**Response (success)**:
```json
{
  "appointment": { "...": "Appointment row, as above" },
  "items": [ { "id": "uuid", "serviceId": "uuid|null", "packageId": "uuid|null", "nameSnapshot": "string", "durationMinutes": 60, "quantity": 1, "unitPriceMinor": 150000, "lineTotalMinor": 150000 } ],
  "staffAssignments": [ { "id": "uuid", "staffId": "uuid", "appointmentItemId": "uuid", "startAt": "ISO 8601", "endAt": "ISO 8601", "cancelledAt": "ISO 8601|null" } ],
  "history": [ { "id": "uuid", "fromStatus": "string|null", "toStatus": "string", "reason": "string|null", "changedBy": "uuid|null", "createdAt": "ISO 8601" } ],
  "invoice": "invoice object, or null if none generated yet"
}
```
**Response (error)**: `APPOINTMENT_NOT_FOUND`.

### PATCH /appointments/:id
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Request body**: `{ "customerNotes": "optional, max 2000", "internalNotes": "optional, max 2000" }`
— only these two fields are editable this way (not time, client, items).
**Response (success)**: updated Appointment row.
**Response (error)**: `APPOINTMENT_NOT_FOUND`.

### PATCH /appointments/:id/status
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Request body**: `{ "status": "confirmed|checked_in|in_progress|completed|cancelled|no_show", "reason": "optional, max 500" }`
**Response (success)**: updated Appointment row.
**Response (error)**: `APPOINTMENT_NOT_FOUND`; `CONFLICT` if the transition
isn't valid from the current status.
**Notes**: Prefer the dedicated transition endpoints below for clarity;
use this one for anything not covered by them.

### POST /appointments/:id/confirm
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Request body**: none
**Response (success)**: updated Appointment (status → `confirmed`).
**Response (error)**: `APPOINTMENT_NOT_FOUND`, `CONFLICT`.

### POST /appointments/:id/reschedule
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Request body**: `{ "startAt": "ISO 8601 datetime", "reason": "optional, max 500" }`
**Response (success)**: updated Appointment with new `startAt`/`endAt`.
**Response (error)**: `APPOINTMENT_NOT_FOUND`; a slot-conflict error if the
new time collides with another booking (same pattern as create).
**Notes**: Same caveat as create — no `force` flag; booking-preference
warnings are client-side only.

### POST /appointments/:id/cancel
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Request body**: optional `{ "reason": "optional, max 500" }` — body may be
omitted entirely.
**Response (success)**: updated Appointment (status → `cancelled`,
`cancelledAt`/`cancellationReason` set).
**Response (error)**: `APPOINTMENT_NOT_FOUND`, `CONFLICT`.
**Notes**: Frees staff-assignment slots. Triggers async Google Calendar
event deletion if one was synced (fire-and-forget).

### POST /appointments/:id/complete
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Request body**: none
**Response (success)**: updated Appointment (status → `completed`,
`completedAt` set).

### POST /appointments/:id/no-show
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Request body**: none
**Response (success)**: updated Appointment (status → `no_show`).

### GET /appointments/:id/history
**Auth**: Bearer + `x-business-id` · permission `appointments.view`
**Response (success)**: just the `history` array (same shape as under
`GET /appointments/:id`).

---

## 8. Availability & Calendar

### GET /calendar/availability
**Auth**: Bearer + `x-business-id` (tenant membership only, no extra permission)
**Query params**: `staffId` (uuid, **required**), `serviceId` (uuid,
optional), `packageId` (uuid, optional), `date` (required, `YYYY-MM-DD`)
**Response (success)**:
```json
{
  "date": "2026-01-15", "timezone": "Asia/Kolkata",
  "slots": [ { "startAt": "2026-01-15T04:30:00.000Z", "endAt": "2026-01-15T05:30:00.000Z" } ]
}
```
**Notes**: Pass `serviceId` or `packageId` to size the slot (duration +
buffers resolve from that item's configured values); omitting both falls
back to a default duration. Slots are already filtered against existing
bookings and staff working hours. Times returned as UTC — convert to
`timezone` for local display.

### GET /calendar/day
**Auth**: Bearer + `x-business-id`
**Query params**: `date` (`YYYY-MM-DD`, required), `staffId` (uuid, optional
— omit for all staff)
**Response (success)**: same shape as week/month, scoped to one day.

### GET /calendar/week
**Auth**: Bearer + `x-business-id`
**Query params**: `weekStart` (`YYYY-MM-DD`, required — first day of the
week), `staffId` (optional)
**Response (success)**:
```json
{
  "timezone": "Asia/Kolkata",
  "events": [ { "appointmentId": "uuid", "appointmentNumber": "string", "status": "confirmed", "startAt": "ISO 8601", "endAt": "ISO 8601", "staffId": "uuid" } ],
  "blockedSlots": [ { "id": "uuid", "staffId": "uuid|null", "startAt": "ISO 8601", "endAt": "ISO 8601", "reason": "string|null" } ]
}
```
**Notes**: Covers `weekStart` through `weekStart + 6 days` inclusive.
`events` excludes cancelled appointments.

### GET /calendar/month
**Auth**: Bearer + `x-business-id`
**Query params**: `month` (`YYYY-MM`, required), `staffId` (optional)
**Response (success)**: same shape as week, covering the full month.

### GET /calendar/blocked-slots
**Auth**: Bearer + `x-business-id`
**Response (success)**: array of blocked-slot rows (full DB rows: `id`,
`businessId`, `staffId`, `startsAt`, `endsAt`, `reason`, `createdBy`,
`createdAt`) — unfiltered by date range; use for management UI, not
calendar rendering.

### POST /calendar/blocked-slots
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Request body**: `{ "staffId": "uuid (optional — omit to block all staff)", "startsAt": "ISO 8601", "endsAt": "ISO 8601", "reason": "optional, max 500" }`
**Response (success)** — `201`: created blocked-slot row.
**Response (error)**: `VALIDATION_ERROR` if `endsAt <= startsAt`.

### DELETE /calendar/blocked-slots/:id
**Auth**: Bearer + `x-business-id` · permission `appointments.manage`
**Response (success)**: `204 No Content`.

---

## 9. Payments, Invoices & Refunds

### POST /payments/manual
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Request body**:
```json
{
  "clientId": "uuid (required)",
  "appointmentId": "uuid (optional)",
  "amountMinor": 150000,
  "currency": "INR (optional, defaults to business currency)",
  "method": "upi | cash | card | bank_transfer | payment_gateway (required)",
  "referenceNumber": "string, max 100 chars (optional; ignored when method is cash)"
}
```
**Response (success)** — `201`:
```json
{
  "id": "uuid", "businessId": "uuid", "appointmentId": "uuid | null",
  "paymentOrderId": null, "clientId": "uuid", "provider": "manual",
  "providerPaymentId": null, "amountMinor": 150000, "currency": "INR",
  "method": "upi", "status": "captured", "referenceNumber": "string | null",
  "mrNumber": "MR-000123", "capturedAt": "2026-12-21T10:00:00.000Z",
  "createdAt": "...", "updatedAt": "..."
}
```
**Response (error)**: `BUSINESS_NOT_FOUND` (shouldn't normally happen for an
authenticated tenant request).
**Notes**: Records an **offline/manually-collected** payment (cash, UPI,
card swipe, bank transfer) — does not call any payment gateway. If
`appointmentId` is given, this also updates the linked invoice's
paid/balance figures and the appointment's aggregate `paymentStatus`
(`unpaid`/`partially_paid`/`paid`); a `pending` appointment is
auto-confirmed on first payment. `mrNumber` is an auto-generated,
business-sequential manual-receipt number. Fires an async outbox event that
emails a payment receipt if the client has an email on file.

### POST /payment-orders — real online checkout (not a stub)
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Request body**:
```json
{ "appointmentId": "uuid (required)", "provider": "razorpay | stripe (optional, defaults to razorpay)" }
```
**Response (success)** — `201`:
```json
{ "id": "uuid", "businessId": "uuid", "appointmentId": "uuid", "provider": "razorpay", "providerOrderId": "order_xxxxxxxxxxxx", "amountMinor": 150000, "currency": "INR", "status": "created", "createdAt": "..." }
```
**Response (error)**: `APPOINTMENT_NOT_FOUND`; `SERVICE_UNAVAILABLE` if the
chosen gateway has no API keys configured server-side.
**Notes**: This calls the real Razorpay/Stripe SDK — `providerOrderId` is
what you hand to the gateway's **mobile SDK** to open its checkout UI. Order
amount always equals the appointment's `totalMinor`. After checkout
completes in the gateway SDK, the gateway calls GlamSync's server-to-server
webhook to confirm payment — **the mobile app never calls a "confirm
payment" endpoint itself**; poll `GET /payments?appointmentId=...` or
`GET /appointments/:id` to see the payment land (can take a few seconds).

### GET /payments
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Query params**: `page`, `limit`, `appointmentId` (uuid, optional),
`clientId` (uuid, optional)
**Response (success)** — paginated, newest first:
```json
{ "id": "uuid", "businessId": "uuid", "appointmentId": "uuid | null", "clientId": "uuid", "clientName": "Priya Sharma", "provider": "manual", "amountMinor": 150000, "currency": "INR", "method": "upi", "status": "captured", "mrNumber": "MR-000123", "capturedAt": "...", "createdAt": "..." }
```
`clientName` falls back to `"Unknown client"` if the client record was
deleted.

### GET /payments/summary
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Response (success)**: `{ "totalCapturedMinor": 4500000 }` — sum of all
`captured` payments, all-time (no date-range query params wired up on this
route).

### GET /payments/:id
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Response (success)**: single payment row (shape above, without
`clientName`).
**Response (error)**: `PAYMENT_NOT_FOUND`.

---

### POST /refunds
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Request body**:
```json
{ "paymentId": "uuid (required)", "amountMinor": 50000, "reason": "string, max 255 chars (optional)" }
```
`amountMinor` optional — omit for a full refund of whatever remains.
**Response (success)** — `201`:
```json
{ "id": "uuid", "businessId": "uuid", "paymentId": "uuid", "amountMinor": 50000, "providerRefundId": null, "status": "pending", "reason": "string | null", "createdAt": "...", "updatedAt": "..." }
```
**Response (error)**: `PAYMENT_NOT_FOUND`; `CONFLICT` if the payment isn't
`captured` (e.g. already fully refunded, or still pending);
`REFUND_EXCEEDS_PAYMENT` if the amount exceeds what's left to refund.
**Notes**: For a **manual** payment, refund is marked `processed`
immediately and the payment flips to `refunded`/`partially_refunded`
synchronously. For a **gateway** payment, the refund row starts `pending`
and only flips to `processed` later, asynchronously, via the gateway's
refund webhook — **poll `GET /payments/:id`** to see final status.

---

### POST /invoices
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Request body**:
```json
{
  "appointmentId": "uuid (required)",
  "items": [ { "description": "Bridal makeup", "qty": 1, "rate": 15000.00 } ],
  "discountMinor": 0,
  "notes": "string (optional)"
}
```
⚠️ Note the unit asymmetry: `items[].rate` is a **decimal major-unit**
amount (rupees, e.g. `15000.00`), while `discountMinor` and all response
amounts are **minor units** (paise). `items` requires ≥ 1 entry; `qty` a
positive integer, `rate` non-negative.
**Response (success)** — `201`:
```json
{
  "id": "uuid", "businessId": "uuid", "appointmentId": "uuid", "clientId": "uuid",
  "invoiceNumber": "INV-000045", "currency": "INR", "subtotalMinor": 1500000,
  "discountMinor": 0, "taxMinor": 270000, "totalMinor": 1770000,
  "paidMinor": 0, "balanceMinor": 1770000, "status": "draft",
  "issuedAt": null, "dueAt": null, "createdAt": "..."
}
```
**Response (error)**: `NOT_FOUND` if the appointment doesn't exist.
**Notes**: Tax is computed server-side from Settings → Payment Settings
(`taxEnabled`/`taxPercentage`) — don't send a tax amount. ⚠️
`paymentTerms`/`cancellationPolicy` settings text is **not** currently
included on the invoice response or its PDF (a known gap).

### GET /invoices
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Query params**: `page`, `limit`
**Response (success)**: paginated invoice rows (shape above).

### GET /invoices/:id
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Response (success)**: single invoice row.

### GET /invoices/:id/pdf — ⚠️ not an actual PDF
**Auth**: Bearer + `x-business-id` · permission `payments.manage`
**Response (success)**: `200`, **`Content-Type: text/html; charset=utf-8`**
— a full styled HTML document (invoice layout, business/client details,
line items), despite the path name.
**Notes**: Meant to be rendered in a `WebView` or converted to PDF
client-side (e.g. a print-to-PDF step) — do not treat this as a
downloadable `.pdf` blob.

---

## 10. Settings

### GET /settings/business
**Auth**: Bearer + `x-business-id`
**Response (success)**:
```json
{
  "id": "uuid", "ownerUserId": "uuid", "name": "Glow Studio",
  "slug": "glow-studio-x7k2", "businessType": "salon",
  "email": "owner@example.com", "phone": "+919876543210",
  "logoUrl": null, "coverImageUrl": null,
  "description": "Bridal and editorial makeup artist.",
  "address": "123 MG Road", "city": "Bengaluru", "state": "Karnataka",
  "countryId": "uuid", "postalCode": "560001", "timezone": "Asia/Kolkata",
  "currency": "INR", "taxRegistrationNumber": null, "status": "active",
  "onboardingCompletedAt": "2026-01-10T08:00:00.000Z",
  "createdAt": "2026-01-01T00:00:00.000Z", "updatedAt": "2026-01-10T08:00:00.000Z"
}
```
**Response (error)**: `BUSINESS_NOT_FOUND` (404, shouldn't normally happen).
**Notes**: Read-only — edit via `PATCH /onboarding/business` (same table).

### GET /settings/booking
**Auth**: Bearer + `x-business-id`
**Response (success)**:
```json
{
  "bookingLeadTimeMinutes": 30, "bookingMaxAdvanceDays": 60,
  "cancellationWindowHours": 24, "allowOnlineBooking": false,
  "allowOnlineRescheduling": false, "allowOnlineCancellation": false,
  "slotStartTime": "08:00", "slotEndTime": "20:00"
}
```
**Notes**: If never saved, these are server defaults (not yet persisted).
The three `allowOnline*` flags default `false` (no client-facing booking
page exists). These prefs are stored but **not enforced server-side** —
enforcement (as soft, overridable warnings) is the mobile app's own
responsibility, same as the web app.

### PATCH /settings/booking
**Auth**: Bearer + `x-business-id`
**Request body** (all optional, partial update):
```json
{
  "bookingLeadTimeMinutes": 30, "bookingMaxAdvanceDays": 60,
  "cancellationWindowHours": 24, "allowOnlineBooking": false,
  "allowOnlineRescheduling": false, "allowOnlineCancellation": false,
  "slotStartTime": "08:00", "slotEndTime": "20:00"
}
```
Constraints: `bookingLeadTimeMinutes` 0–10080 (int), `bookingMaxAdvanceDays`
1–365 (int), `cancellationWindowHours` 0–720 (int), `slotStartTime`/
`slotEndTime` must match `HH:MM` (24h).
**Response (success)**: same shape, message `"Booking preferences saved"`.

### GET /settings/notifications
**Auth**: Bearer + `x-business-id`
**Response (success)**:
```json
{ "newBookingAlerts": true, "appointmentReminders": true, "paymentUpdates": true, "weeklySummary": false, "reminderHoursBefore": [24, 2] }
```

### PATCH /settings/notifications
**Auth**: Bearer + `x-business-id`
**Request body** (all optional): same shape as GET.
`reminderHoursBefore` is an array of non-negative integers.
**Response (success)**: same shape, message
`"Notification preferences saved"`.

### GET /settings/payment
**Auth**: Bearer + `x-business-id`
**Response (success)**:
```json
{ "currency": "INR", "taxEnabled": false, "taxPercentage": 0, "acceptOnlinePayments": false, "sendPaymentReceipts": true, "paymentTerms": null, "cancellationPolicy": null }
```

### PATCH /settings/payment
**Auth**: Bearer + `x-business-id`
**Request body** (all optional):
```json
{ "currency": "INR", "taxEnabled": true, "taxPercentage": 18, "acceptOnlinePayments": false, "sendPaymentReceipts": true, "paymentTerms": "Payment due within 7 days of invoice.", "cancellationPolicy": "50% refund if cancelled 48+ hours in advance." }
```
`taxPercentage`: integer 0–100. `paymentTerms`/`cancellationPolicy`: free
text, max 2000 chars.
**Response (success)**: same shape, message `"Payment settings saved"`.
**Notes**: `acceptOnlinePayments` is just a stored flag — manual payment
recording and the real Razorpay/Stripe order flow (`POST /payment-orders`)
both exist regardless of this flag. `currency` here also updates
`businesses.currency` directly.

### GET /settings/subscription
**Auth**: Bearer + `x-business-id`
**Response (success)**: `null`, or:
```json
{ "id": "uuid", "status": "trialing", "startedAt": "2026-01-01T00:00:00.000Z", "currentPeriodEnd": "2026-03-01T00:00:00.000Z", "planName": "Professional", "planCode": "professional", "priceMinor": 49900, "currency": "INR", "billingPeriod": "monthly" }
```
**Notes**: Read-only. GlamSync has a single Professional plan
(₹499/month or ₹4,999/year, first 2 months free). No upgrade/checkout
endpoint exists yet.

---

## 11. Locations (public, no auth)

### GET /locations/countries
**Auth**: none
**Response (success)**: array, ordered by name:
```json
[ { "id": "uuid", "name": "India", "isoCode": "IN", "dialCode": "+91", "currencyCode": "INR", "timezoneDefault": "Asia/Kolkata" } ]
```

### GET /locations/countries/:countryId/states
**Auth**: none
**Response (success)**: array, ordered by name:
```json
[ { "id": "uuid", "name": "Karnataka", "countryId": "uuid" } ]
```

---

## 12. Integrations — Google Calendar

### POST /integrations/google-calendar/connect — ⚠️ browser-based OAuth
**Auth**: Bearer + `x-business-id`
**Request body**: none
**Response (success)**: `{ "authUrl": "https://accounts.google.com/o/oauth2/v2/auth?..." }`
**Response (error)**: `SERVICE_UNAVAILABLE` (503) — integration not
configured server-side.
**Notes — important for mobile**: `authUrl` must be opened in a **browser
context** (in-app browser / `SFSafariViewController` on iOS, Chrome Custom
Tabs on Android), not a native SDK flow. After consent, Google redirects to
this API's own unauthenticated callback route (server-side only, never call
it directly), which itself redirects the browser to a **web URL**
(`{APP_URL}/settings?tab=Integrations&googleCalendarConnected=1` or
`&googleCalendarError=<reason>`) — not a native deep link. The mobile app
must detect that the in-app browser navigated to a URL starting with
`APP_URL`, parse the query params itself, close the browser view, then call
`GET /integrations/google-calendar/status` to confirm. This is the one flow
in this API that isn't natively mobile-friendly as shipped.

### GET /integrations/google-calendar/status
**Auth**: Bearer + `x-business-id`
**Response (success)**: `{ "connected": true, "connectedAccountEmail": "owner@gmail.com" }`
or `{ "connected": false }` if never connected.

### DELETE /integrations/google-calendar
**Auth**: Bearer + `x-business-id`
**Request body**: none
**Response (success)**: `204 No Content`.
**Notes**: Soft-disconnects (deactivates stored credential) — does not
delete events already created on the user's Google Calendar.

---

## 13. Dashboard

### GET /dashboard/summary
**Auth**: Bearer + `x-business-id` · permission `reports.view`
**Response (success)**:
```json
{
  "stats": [
    { "label": "Total Bookings", "value": "1,284", "change": "", "icon": "bookings" },
    { "label": "Today's Appointments", "value": "03", "change": "", "icon": "calendar" },
    { "label": "Monthly Revenue", "value": "₹45,000", "change": "", "icon": "revenue" },
    { "label": "New Clients", "value": "12", "change": "", "icon": "clients" }
  ],
  "appointments": [ { "id": "uuid", "appointmentNumber": "string", "clientId": "uuid", "clientName": "string", "location": "string|null", "startAt": "ISO datetime", "endAt": "ISO datetime", "status": "string", "totalMinor": 150000, "currency": "INR", "primaryServiceName": "string|null" } ],
  "topServices": [ { "serviceId": "uuid", "name": "string", "bookingCount": 42 } ]
}
```
**Notes**: ⚠️ `stats[].value` is a **pre-formatted display string**
(already currency/number-formatted server-side) — render as-is, don't
re-parse for math. `change` is always `""` (not implemented). This month
only; `appointments` capped to next 4 upcoming; `topServices` capped to top
3 all-time completed.

### GET /dashboard/upcoming-appointments
**Auth**: Bearer + `x-business-id` · permission `reports.view`
**Response (success)**: array of the same appointment shape as above,
ordered by soonest `startAt`. ⚠️ **Not paginated, no limit** — returns every
future appointment.

### GET /dashboard/recent-bookings
**Auth**: Bearer + `x-business-id` · permission `reports.view`
**Response (success)**: same appointment shape, ordered by `createdAt`
descending. ⚠️ **Not paginated, no limit applied** (likely an unintentional
gap server-side — the `/summary` variant caps at 3, this standalone route
does not) — be ready to handle a large array for a long-running business.

### GET /dashboard/top-services
**Auth**: Bearer + `x-business-id` · permission `reports.view`
**Response (success)**: array of `{ serviceId, name, bookingCount }`,
ordered by `bookingCount` descending. ⚠️ **Not paginated, no limit
applied** (same caveat as above). Only counts `completed` appointments.

---

## 14. Marketing — ⚠️ non-functional stub

### GET /marketing/campaigns
**Auth**: Bearer + `x-business-id` (tenant membership only)
**Response (success)**: array of campaign rows:
```json
{
  "id": "uuid", "businessId": "uuid", "name": "string",
  "channel": "email|whatsapp|sms", "status": "draft|scheduled|sending|completed|cancelled",
  "templateId": "uuid|null", "audienceFilter": "object|null",
  "subject": "string|null", "body": "string|null",
  "scheduledAt": "ISO datetime|null", "startedAt": "ISO datetime|null", "completedAt": "ISO datetime|null",
  "createdBy": "uuid|null", "createdAt": "ISO datetime", "updatedAt": "ISO datetime"
}
```
**⚠️ This whole feature is a non-functional stub.** You can store/update
campaign rows, but nothing actually sends anything — there is no worker,
scheduler, or outbox consumer that dispatches campaigns. Setting
`status: "sending"` does **not** trigger a send; it's just a stored field.
There's also no endpoint to attach recipients to a campaign. **Do not build
UI implying campaigns will be delivered.**

### GET /marketing/campaigns/:id
**Response (success)**: single campaign object.
**Response (error)**: `NOT_FOUND`.

### POST /marketing/campaigns
**Request body**:
```json
{ "name": "string, 1-150 chars, required", "channel": "email|whatsapp|sms, required", "subject": "string, max 255 chars, optional", "body": "string, optional", "scheduledAt": "ISO datetime, optional" }
```
**Response (success)** — `201`: created campaign (status defaults `draft`).

### PATCH /marketing/campaigns/:id
**Request body**: all create fields, now optional, plus optional `status`.
**Response (success)**: updated campaign.
**Response (error)**: `NOT_FOUND`.

### DELETE /marketing/campaigns/:id
**Response (success)**: `204 No Content`.
**Response (error)**: `NOT_FOUND`.

---

## 15. Reviews

### GET /reviews
**Auth**: Bearer + `x-business-id` (tenant membership only)
**Response (success)**: array, **not paginated** — every review for the
business:
```json
{ "id": "uuid", "businessId": "uuid", "clientId": "uuid", "appointmentId": "uuid|null", "rating": 1, "comment": "string|null", "businessReply": "string|null", "moderationStatus": "pending|approved|rejected", "createdAt": "ISO datetime", "repliedAt": "ISO datetime|null" }
```
**Notes**: ⚠️ **There is no endpoint to create a review** — reviews must
originate from some other mechanism not present in this API surface. A
mobile client cannot submit a review today, only list/view/reply to
existing ones.

### GET /reviews/summary
**Auth**: Bearer + `x-business-id`
**Response (success)**: `{ "averageRating": 4.5, "totalCount": 12 }`
(`0`/`0` if no reviews yet, never `null`).

### GET /reviews/:id
**Response (success)**: single review object.
**Response (error)**: `NOT_FOUND`.

### POST /reviews/:id/reply
**Auth**: Bearer + `x-business-id`
**Request body**: `{ "businessReply": "string, 1-2000 chars, required" }`
**Response (success)**: updated review, `businessReply` + `repliedAt` set.
**Response (error)**: `NOT_FOUND`.
**Notes**: Replying again simply overwrites the previous reply — no
history, and no guard against replying twice.

---

## Appendix: known gaps / things not to build against

- **No plan upgrade/checkout flow** — `GET /settings/subscription` is
  read-only; there's a single Professional plan with no in-app billing yet.
- **Marketing campaigns don't send anything** (section 14).
- **Reviews have no creation endpoint** (section 15) and client
  communication history is a permanent stub (`GET /clients/:id/communication-history`
  always returns `[]`).
- **Booking-preference enforcement (lead time, max advance, slot hours,
  cancellation window) is not server-enforced** — it must be replicated
  client-side if wanted, same as the web app.
- **Google Calendar connect is browser-based**, not a native SDK flow — see
  section 12.
- **Invoice "PDF" is actually HTML** — see section 9.
- Dashboard's `recent-bookings` and `top-services` endpoints currently
  return **unbounded arrays** (no limit applied) — plan for potentially
  large payloads on a long-running business, pending a possible future
  backend fix.
