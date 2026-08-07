# nexStayIn Database Relationships

## Identity

- `identity.users` is the tenant identity root.
- `identity.users.aadhaar_hash` is the only lookup key for Aadhaar search.
- `identity.documents`, `identity.contacts`, `identity.verification`, `identity.user_reputation`, and `identity.active_stay_status` attach to `identity.users`.
- `identity.users` stores fraud summaries only: risk level, report count, and latest report timestamp.

## Property

- `property.owners` own many `property.properties`.
- `property.properties` have many `property.rooms`, `property.licenses`, amenities, and occupancy rows.
- `property.occupancy` mirrors active room usage and links each active occupant to a stay.

## Stay

- `stay.stays` owns lifecycle state for each tenant stay.
- One tenant can have many historical stays, but a partial unique index allows only one active lifecycle state.
- `stay.payments`, `stay.deposits`, `stay.transfers`, `stay.co_tenant_feedback`, and `stay.stay_history_logs` attach to stays.
- Checkout is modeled with `checkout_stage`, `checkout_workflow_state`, and immutable history logs.

## Threat

- `threat.fraud_reports` links detailed fraud records to users, properties, and stays.
- `threat.investigations`, `threat.evidence`, `threat.risk_events`, and `threat.resolutions` hold investigative details outside the user profile.

## Security

- `auth.users_auth` is the login principal.
- `auth.roles`, `auth.permissions`, and `auth.role_permissions` define RBAC.
- `auth.user_roles` can scope a role to a property.
- `audit.audit_logs` and `audit.access_logs` provide security and compliance trails.

