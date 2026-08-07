# nexStayIn Workflows

## Aadhaar Search

1. API receives Aadhaar over TLS.
2. Service normalizes digits and computes HMAC-SHA256 with `AADHAAR_HASH_SECRET`.
3. Query uses `identity.users.aadhaar_hash`.
4. Response returns identity summary only. Plain Aadhaar is discarded.

## User Registration

1. Compute Aadhaar hash.
2. Reject duplicate hash.
3. Encrypt Aadhaar using AES-256-GCM.
4. Insert `identity.users`, `identity.verification`, `identity.user_reputation`, and `identity.active_stay_status` in one transaction.
5. Write audit log.

## Tenant Check-in

1. Validate tenant, property, room, and capacity.
2. Insert `stay.stays`.
3. Insert active `property.occupancy`.
4. Trigger updates `identity.active_stay_status`.
5. Insert stay history log and audit log.

## Tenant Checkout

1. Request moves stay to `CHECKOUT_PENDING` and stage `REQUESTED`.
2. Operational review can advance `checkout_stage`.
3. Completion moves stay to `COMPLETED`.
4. Occupancy closes with `occupied_until`.
5. Trigger clears active-stay summary.
6. Reputation recalculates with explainable score inputs.

## Co-tenant Feedback

1. Validate reviewer and reviewee are different tenants.
2. Validate reviewer/reviewee stays overlap in the same room/property.
3. Insert feedback with `is_verified_overlap = true`.
4. Recalculate reviewee reputation.

## Fraud Reporting

1. Insert detailed report in `threat.fraud_reports`.
2. Threat trigger updates only fraud summary columns on `identity.users`.
3. Investigation, evidence, risk events, and resolution stay in threat schema.
4. Admin dashboard reads detailed threat records through RBAC-protected routes.

## Platform subscriptions

Owner SaaS subscription lifecycle (purchase, renewal, upgrade, downgrade, cancellation, expire): see [Workflow 3 — Subscription Lifecycle](../workflows/workflow-3-subscription-lifecycle.md).

