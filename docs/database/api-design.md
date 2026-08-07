# nexStayIn API Design

Base path: `/api/v1`

## Auth

- `POST /auth/login`
  - Public.
  - Returns JWT with `sub`, `roles`, and `permissions`.

## Identity

- `POST /identity/aadhaar-search`
  - Permission: `identity:read`.
  - Body: `{ "aadhaar": "123412341234" }`
  - Server computes HMAC hash and performs indexed lookup.

- `POST /identity/tenants`
  - Permission: `identity:write`.
  - Creates reusable tenant identity.
  - Persists only `aadhaar_hash` and `aadhaar_encrypted`.

- `GET /identity/tenants/:userId/summary`
  - Permission: `identity:read`.
  - Reads `identity.v_tenant_summary`.

## Property

- `POST /properties`
  - Permission: `property:manage`.
  - Creates a managed property.

- `POST /properties/:propertyId/rooms`
  - Permission: `property:manage`.
  - Adds room inventory.

- `GET /properties/:propertyId/occupancy-summary`
  - Permission: `property:manage`.
  - Reads `property.v_property_occupancy_summary`.

## Stay Lifecycle

- `POST /stays/checkin`
  - Permission: `stay:checkin`.
  - Creates stay, active occupancy, history log, and active-stay summary.

- `POST /stays/:stayId/checkout/request`
  - Permission: `stay:checkout`.
  - Moves active stay into checkout workflow.

- `POST /stays/:stayId/checkout/complete`
  - Permission: `stay:checkout`.
  - Completes stay, closes occupancy, updates active status, and recalculates reputation.

- `POST /stays/co-tenant-feedback`
  - Permission: `identity:write`.
  - Requires verified overlap in same room/property before insert.

## Threat

- `POST /threat/fraud-reports`
  - Permission: `threat:report`.
  - Creates detailed fraud report in threat schema and updates user fraud summary by trigger.

- `GET /threat/users/:userId/fraud-summary`
  - Permission: `threat:investigate`.
  - Reads threat summary view.

