# Workflow 3 — Subscription Lifecycle

Implementation spec for owner **SaaS subscription** lifecycle: purchase, renewal, upgrade, downgrade, cancellation, and expire.

**Scope:** Platform access for PG owners (Starter / Growth plans, monthly / annual billing).

**Out of scope:** Tenant rent billing (`billing` module), enterprise contact-sales leads, Azure deploy.

**Related docs:** [Razorpay setup](../RAZORPAY_SETUP.md) · [Database workflows](../database/workflows.md)

---

## 1. Overview

### Goals

- Tie owner console access to an active paid subscription.
- Enforce plan limits (`max_properties`, `max_beds`) from `subscription_plan_configs`.
- Support self-service (owner) and override (admin) for plan changes and cancellation.
- Integrate with Razorpay for payment capture and (optionally) recurring billing.

### Actors

| Actor | Role |
|-------|------|
| Prospect | First-time signup + purchase |
| Owner | Renewal, upgrade, downgrade, cancel, reactivate |
| Admin | Plan catalog, per-owner overrides, manual provisioning |
| Razorpay | Orders, subscriptions, webhooks |
| Cron / worker | Period rollover, grace expiry, renewal reminders |

### Success criteria

- Every provisioned owner has a live `OwnerSubscription` record (except explicit manual bypass).
- Expired or unpaid owners cannot use owner console features (except reactivate/billing).
- Plan limits block property/bed creation when exceeded.
- All lifecycle transitions are auditable in `SubscriptionEvent`.

### Important distinction

| Module | Purpose |
|--------|---------|
| `signup` + this workflow | **Owner SaaS subscription** (platform fee) |
| `billing` | **Tenant rent** (PG operator ↔ tenant) |

Do not conflate tenant payment APIs with owner subscription APIs.

---

## 2. Current state (baseline)

| Stage | Status | Existing code |
|-------|--------|---------------|
| **Purchase** | Partial — one-time signup only | `signup.service.ts`, `payment.service.ts`, `OwnerSignupPage.tsx` |
| **Renewal** | Not built | Razorpay **Orders** only; no period tracking |
| **Upgrade** | Not built | Plan catalog in `SubscriptionPlanConfig`; not on `Owner` |
| **Downgrade** | Not built | Same as upgrade |
| **Cancellation** | Not built | `SignupStatus.CANCELLED` enum unused |
| **Expire** | Not built | Only credential-link expiry on `OwnerCredentialDelivery` |

**Today:** `OwnerSignup` is a signup/payment ledger. Plan choice is not copied to a live subscription after provision. `max_properties` / `max_beds` are display-only.

---

## 3. Lifecycle state machine

```mermaid
stateDiagram-v2
  [*] --> trialing: purchase
  trialing --> active: payment_ok
  active --> active: renewal
  active --> active: upgrade
  active --> active: downgrade_scheduled
  active --> cancelling: cancellation_requested
  cancelling --> cancelled: period_end
  active --> past_due: renewal_failed
  past_due --> active: renewal_recovered
  past_due --> expired: grace_elapsed
  cancelled --> expired: period_end
  expired --> active: repurchase
```

### Subscription statuses

| Status | Meaning | Owner access |
|--------|---------|--------------|
| `trialing` | Signed up, payment pending | None (signup flow only) |
| `active` | Paid and within current period | Full |
| `past_due` | Renewal failed; within grace window | Full (with banner) |
| `cancelling` | Cancel requested; runs until period end | Full until end |
| `cancelled` | Period ended after cancel; not yet hard-expired | Read-only or blocked |
| `expired` | No valid subscription | Reactivate only |

Optional denormalized field on `Owner`: `subscription_status` for fast route gating (see §5).

---

## 4. Billing models (Razorpay)

Two supported models. **Document both; recommend Subscriptions for production.**

| | **Razorpay Subscriptions** (recommended) | **Manual Orders per period** |
|--|------------------------------------------|------------------------------|
| Auto-charge | Yes — card/UPI mandate | No — owner pays each period |
| Webhooks | `subscription.charged`, `subscription.pending`, `subscription.halted`, `payment.failed` | `payment.captured` (reuse signup pattern) |
| Implementation | New Razorpay Subscriptions API integration | Reuses `payment.service.ts` order flow |
| Dunning / retry | Razorpay retry settings + webhooks | Custom cron + email reminders |
| Best for | Monthly / annual recurring SaaS | Phase 1 MVP, annual invoice-style |
| Refunds on plan change | Razorpay proration / credit notes | Manual calculation or defer to period end |

**Recommendation**

- **Production:** Razorpay Subscriptions (`SUBSCRIPTION_DEFAULT_BILLING_MODEL=subscriptions`).
- **Phase 1 / fallback:** Manual Orders (`orders`) — owner receives renewal prompt and pays via checkout before `current_period_end`.

Env: `SUBSCRIPTION_DEFAULT_BILLING_MODEL=subscriptions|orders` (default `subscriptions` when keys configured).

---

## 5. Data model (proposed)

Add to `public` schema in `stayid-backend/prisma/schema.prisma`.

### Enums

```prisma
enum SubscriptionStatus {
  TRIALING
  ACTIVE
  PAST_DUE
  CANCELLING
  CANCELLED
  EXPIRED
}

enum SubscriptionSource {
  SIGNUP
  MANUAL      // seed / admin bypass
  ADMIN
}

enum SubscriptionEventType {
  PURCHASED
  RENEWED
  UPGRADED
  DOWNGRADE_SCHEDULED
  DOWNGRADED
  CANCELLATION_REQUESTED
  CANCELLED
  RENEWAL_FAILED
  EXPIRED
  REACTIVATED
  ADMIN_OVERRIDE
}
```

### `OwnerSubscription`

| Field | Type | Notes |
|-------|------|-------|
| `subscription_id` | UUID PK | |
| `owner_id` | UUID FK → `Owner` | unique (one active sub per owner) |
| `plan_key` | string FK → `SubscriptionPlanConfig` | e.g. `STARTER`, `GROWTH` |
| `billing_cycle` | `SignupBillingCycle` | `MONTHLY` / `ANNUAL` |
| `status` | `SubscriptionStatus` | see state machine |
| `current_period_start` | timestamptz | |
| `current_period_end` | timestamptz | renewal / expire anchor |
| `cancel_at_period_end` | boolean | default false |
| `scheduled_plan_key` | string? | pending downgrade |
| `razorpay_subscription_id` | string? | Subscriptions model |
| `razorpay_customer_id` | string? | |
| `billing_model` | string | `subscriptions` \| `orders` |
| `source` | `SubscriptionSource` | |
| `signup_id` | UUID? FK → `OwnerSignup` | link first purchase |
| `created_at` / `updated_at` | timestamptz | |

### `SubscriptionInvoice`

| Field | Type | Notes |
|-------|------|-------|
| `invoice_id` | UUID PK | |
| `subscription_id` | UUID FK | |
| `period_start` / `period_end` | timestamptz | |
| `amount_paise` | int | |
| `status` | string | `pending`, `paid`, `failed`, `refunded` |
| `razorpay_order_id` | string? | Orders model |
| `razorpay_payment_id` | string? | |
| `paid_at` | timestamptz? | |

### `SubscriptionEvent`

| Field | Type | Notes |
|-------|------|-------|
| `event_id` | UUID PK | |
| `subscription_id` | UUID FK | |
| `event_type` | `SubscriptionEventType` | |
| `payload` | JSON? | plan change details, amounts |
| `actor_auth_user_id` | UUID? | owner or admin |
| `created_at` | timestamptz | |

### Optional: denormalize on `Owner`

- `subscription_status` — avoids join on every request; sync via service layer on transition.
- Tradeoff: extra write on every status change vs simpler guards in `OwnerRoute` and JWT middleware.

### Enforcement hooks

- `property.service.ts` — before create property / room / bed: load active subscription + plan config; reject if over `max_properties` / `max_beds`.
- Auth guard (new or extend existing) — reject mutating owner APIs when `status` is `expired` (allow read + subscription routes only).

---

## 6. API surface

### Owner (authenticated)

| Method | Route | Purpose |
|--------|-------|---------|
| `GET` | `/owners/me/subscription` | Current plan, status, period dates, limits |
| `POST` | `/owners/me/subscription/renew` | Manual-order renewal checkout |
| `POST` | `/owners/me/subscription/upgrade` | `{ planKey, billingCycle? }` |
| `POST` | `/owners/me/subscription/downgrade` | `{ planKey, effectiveAt: 'period_end' }` |
| `POST` | `/owners/me/subscription/cancel` | `{ atPeriodEnd: true }` default |
| `GET` | `/owners/me/subscription/invoices` | Payment history |

Permissions: owner role (or `billing` nav module for sub-owners if extended later).

### Public (existing — extend on provision)

| Method | Route | Change |
|--------|-------|--------|
| `POST` | `/public/signup` | unchanged |
| `POST` | `/public/signup/:id/payment` | unchanged |
| `POST` | `/public/signup/payment/verify` | **+ create `OwnerSubscription` on provision** |
| `POST` | `/public/razorpay/webhook` | **+ handle subscription.* events** |

### Admin

| Method | Route | Purpose |
|--------|-------|---------|
| `GET` | `/admin/subscription-plans` | existing — plan catalog |
| `PATCH` | `/admin/subscription-plans/:planKey` | existing — pricing/limits |
| `GET` | `/admin/owners/:ownerId/subscription` | Per-owner subscription detail |
| `PATCH` | `/admin/owners/:ownerId/subscription` | Override plan, extend period, comp access |
| `GET` | `/admin/subscriptions` | List all subscriptions (filter by status) |

### Webhooks (Razorpay)

Extend or split from `public-signup.controller.ts`:

| Event | Action |
|-------|--------|
| `payment.captured` | Signup provision (existing) + manual renewal invoice paid |
| `subscription.charged` | Extend `current_period_end`, `status=active`, log `RENEWED` |
| `subscription.pending` | Log; optional owner email |
| `subscription.halted` | `status=past_due` or `expired` |
| `payment.failed` | `status=past_due`, start grace timer |

Idempotency: store processed webhook event IDs; ignore duplicates.

---

## 7. Frontend work

| UI | Route / location | Purpose |
|----|------------------|---------|
| Owner subscription page | `/owner/settings/subscription` (new) | Plan, renewal date, usage vs limits, actions |
| Expired / past-due banner | Owner shell layout | CTA to renew |
| Upgrade / downgrade modals | Subscription page | Confirm plan change |
| Cancel flow | Subscription page | Confirm cancel-at-period-end |
| Admin owner detail | Extend admin owners UI | Status, override, invoices |
| Signup | `OwnerSignupPage.tsx` | No UX change; backend seeds subscription |
| Landing FAQ | `LandingPage.tsx` | Copy already mentions cancel/upgrade — wire to real behavior |

**New files**

- `frontend/dashboard/src/api/subscription.ts` — owner subscription API client
- `frontend/dashboard/src/features/owner/pages/OwnerSubscriptionPage.tsx`
- Types in `frontend/dashboard/src/types/subscription.ts`

**Session / routing**

- Extend `OwnerRoute.tsx` (or owner layout) to redirect expired owners to subscription/reactivate page.
- Optional: include `subscriptionStatus` in login/refresh response to avoid extra round-trip.

---

## 8. Lifecycle stages (implementation detail)

Each stage uses the same checklist: purpose, triggers, flow, APIs, DB, UI, Razorpay, edge cases, acceptance criteria.

---

### 8.1 Purchase

**Purpose:** New owner pays for Starter/Growth and receives a provisioned account with an active subscription period.

**Triggers:** Prospect completes `/signup` checkout.

**Preconditions**

- Plan active in `subscription_plan_configs`.
- Email not already registered as owner.
- Razorpay configured (`SIGNUP_PAYMENT_MODE=razorpay`) or mock mode for dev.

**Backend flow (existing + gap)**

1. `POST /public/signup` — create/resume `OwnerSignup` (`PENDING_PAYMENT`).
2. `POST /public/signup/:signupId/payment` — create Razorpay Order; store `razorpay_order_id`.
3. Owner pays via Razorpay Checkout.
4. `POST /public/signup/payment/verify` **or** webhook `payment.captured`:
   - Verify signature.
   - Set signup `PAID` → provision `Owner`, `users_auth`, roles.
   - Issue credential delivery token.
5. **NEW:** Create `OwnerSubscription`:
   - `plan_key`, `billing_cycle` from signup.
   - `status=ACTIVE`, `current_period_start=now`, `current_period_end` = +1 month or +1 year.
   - `source=SIGNUP`, `signup_id`, `billing_model` from env.
   - If `billing_model=subscriptions`, create Razorpay Subscription and store IDs.
6. Insert `SubscriptionEvent` (`PURCHASED`).
7. Insert first `SubscriptionInvoice` (`paid`).

**API endpoints:** Existing public signup routes (see §6).

**DB writes:** `owner_signups`, `owners`, `users_auth`, **`owner_subscriptions`**, **`subscription_invoices`**, **`subscription_events`**.

**Frontend:** `LandingPage` → `OwnerSignupPage` → Razorpay → `CredentialsPage` (unchanged).

**Razorpay:** Order + optional Subscription create on first payment.

**Edge cases**

- Duplicate webhook + verify: idempotent on `razorpay_payment_id`.
- Payment success but provision fails: signup stays `PAID`; admin retry or manual fix.
- Bootstrap owners (`SEED_*`, admin provision): create subscription with `source=MANUAL`, far-future `current_period_end` or no expiry for dev.

**Acceptance criteria**

- [ ] After signup payment, owner can log in and `GET /owners/me/subscription` returns active plan.
- [ ] Plan limits match purchased tier.
- [ ] Signup record links to subscription via `signup_id`.

---

### 8.2 Renewal

**Purpose:** Extend subscription period and collect payment for the next billing cycle.

**Triggers**

- **Subscriptions model:** Razorpay auto-charge at period end; webhook `subscription.charged`.
- **Orders model:** Cron finds subscriptions where `current_period_end` within N days; owner pays via `POST /owners/me/subscription/renew`.
- Manual: owner clicks “Renew now” before expiry.

**Preconditions**

- Subscription `status` in `active`, `past_due`, or `cancelling` (if renew before period end cancels cancel — product decision: **allow renew to clear cancel**).
- Not `expired` without reactivation path.

**Backend flow — Razorpay Subscriptions**

1. Razorpay charges customer at billing cycle.
2. Webhook `subscription.charged` received.
3. Verify webhook signature.
4. Extend `current_period_start` / `current_period_end` by one cycle.
5. Set `status=ACTIVE`; clear `cancel_at_period_end` if renew reactivates.
6. Insert `SubscriptionInvoice` (paid) + `SubscriptionEvent` (`RENEWED`).

**Backend flow — Manual Orders**

1. Daily job: select subscriptions where `current_period_end <= now + 7 days` and `status=ACTIVE`.
2. Send reminder (email / in-app banner) — optional Phase 2.
3. Owner calls `POST /owners/me/subscription/renew` → create Razorpay Order for plan amount.
4. On `payment.captured` / verify: same period extension as above.

**Backend flow — failure**

1. Webhook `payment.failed` or charge miss → `status=PAST_DUE`.
2. Start grace window (`SUBSCRIPTION_GRACE_DAYS`, default 3).
3. Cron: if grace elapsed → transition to `EXPIRED` (see §8.6).

**API endpoints:** `POST /owners/me/subscription/renew`, webhooks.

**DB writes:** `owner_subscriptions`, `subscription_invoices`, `subscription_events`.

**Frontend:** Subscription page shows “Renews on {date}”; past-due banner with “Pay now”.

**Edge cases**

- Double charge same period: idempotent on `razorpay_payment_id` / invoice period.
- Owner on annual plan mid-cycle: renewal only at `current_period_end`.

**Acceptance criteria**

- [ ] Active subscription period extends after successful renewal.
- [ ] Failed payment moves to `past_due`; recovery restores `active`.
- [ ] Invoice list shows renewal payments.

---

### 8.3 Upgrade

**Purpose:** Move owner to a higher tier (e.g. Starter → Growth) with more limits.

**Triggers:** Owner requests upgrade on subscription page; admin override.

**Preconditions**

- Target plan `is_active`.
- Target limits ≥ current property/bed usage (or block with message listing excess).
- Subscription `status=ACTIVE`.

**Backend flow**

1. Validate target plan and usage counts.
2. Compute price difference (proration optional Phase 2; **Phase 1: charge full new plan price or Razorpay plan change API**).
3. **Immediate (default):**
   - Charge via Razorpay (order or subscription plan update).
   - On success: update `plan_key`, recalculate `amount` if stored, log `UPGRADED`.
   - Limits effective immediately.
4. Insert `SubscriptionEvent` with `{ fromPlan, toPlan, prorationPaise? }`.

**API endpoints:** `POST /owners/me/subscription/upgrade`, `PATCH /admin/owners/:ownerId/subscription`.

**DB writes:** `owner_subscriptions`, `subscription_invoices`, `subscription_events`.

**Frontend:** Plan comparison cards; confirm upgrade modal.

**Razorpay:** Subscription plan change API or one-off order for difference.

**Edge cases**

- Upgrade while `past_due`: require pay outstanding first.
- Upgrade then downgrade same day: apply downgrade-at-period-end rules.

**Acceptance criteria**

- [ ] After upgrade, `GET /owners/me/subscription` shows new plan.
- [ ] Owner can create resources up to new limits.
- [ ] Audit event recorded.

---

### 8.4 Downgrade

**Purpose:** Move owner to a lower tier at period end (default) to avoid refund complexity.

**Triggers:** Owner requests downgrade; admin override.

**Preconditions**

- Target plan active.
- **Usage fit:** `property_count <= target.max_properties` and `bed_count <= target.max_beds`; else return 409 with remediation steps.

**Backend flow**

1. Validate usage against target limits.
2. Set `scheduled_plan_key` = target; `effective_at = current_period_end`.
3. Log `DOWNGRADE_SCHEDULED`.
4. At period rollover job (or on renewal webhook):
   - Apply `plan_key = scheduled_plan_key`.
   - Clear `scheduled_plan_key`.
   - Log `DOWNGRADED`.
5. If Razorpay Subscriptions: schedule plan change at cycle end via API.

**API endpoints:** `POST /owners/me/subscription/downgrade` with `{ planKey }`.

**DB writes:** `owner_subscriptions`, `subscription_events`.

**Frontend:** Show “Downgrade to {plan} effective {date}”; allow cancel scheduled downgrade.

**Edge cases**

- Owner adds properties after scheduling downgrade: re-validate at apply time; block apply if over limit.
- Immediate downgrade (admin only): same validation; may require manual refund outside system.

**Acceptance criteria**

- [ ] Downgrade takes effect at period end, not immediately (owner default).
- [ ] Block downgrade when over target limits with clear error.
- [ ] Scheduled downgrade visible in UI.

---

### 8.5 Cancellation

**Purpose:** Owner stops renewal; access continues until `current_period_end` (cancel anytime — matches landing copy).

**Triggers:** Owner clicks Cancel subscription; admin immediate cancel (rare).

**Preconditions**

- Subscription `status=ACTIVE` or `PAST_DUE`.

**Backend flow — cancel at period end (default)**

1. Set `cancel_at_period_end=true`, `status=CANCELLING`.
2. Razorpay: cancel subscription at cycle end (do not revoke immediately).
3. Log `CANCELLATION_REQUESTED`.
4. Owner retains access until `current_period_end`.
5. At period end job: `status=CANCELLED` then → `EXPIRED` if no payment (see §8.6).

**Backend flow — immediate (admin only)**

1. Set `status=CANCELLED`, `current_period_end=now`.
2. Revoke Razorpay subscription immediately.
3. Log `CANCELLED` + `ADMIN_OVERRIDE`.

**API endpoints:** `POST /owners/me/subscription/cancel` with `{ atPeriodEnd: true }`.

**DB writes:** `owner_subscriptions`, `subscription_events`.

**Frontend:** Settings → Subscription → Cancel; modal shows access-until date.

**Edge cases**

- Cancel then renew before period end: clear `cancel_at_period_end`, restore auto-renew.
- Sub-owner accounts: cancellation applies to owner entity (primary owner action).

**Acceptance criteria**

- [ ] After cancel request, owner keeps access until period end.
- [ ] No further auto-charges after cancel-at-period-end.
- [ ] Owner can see cancellation pending state in UI.

---

### 8.6 Expire

**Purpose:** End platform access when subscription is unpaid or cancelled past period end.

**Triggers**

- Cron: `current_period_end < now` and (`status=CANCELLING` or `PAST_DUE` past grace).
- Webhook: `subscription.halted` with no recovery.

**Preconditions**

- Grace elapsed for `past_due` (`SUBSCRIPTION_GRACE_DAYS`, default 3).

**Backend flow**

1. Daily job selects eligible subscriptions.
2. Set `status=EXPIRED`.
3. Log `EXPIRED`.
4. Optional: notify owner email / push.
5. **Access gating:** owner JWT/session still valid but mutating APIs return 402/403 with `subscription_expired` code; read-only where needed.

**Reactivation**

1. Owner visits `/owner/settings/subscription` or dedicated `/owner/reactivate`.
2. `POST /owners/me/subscription/renew` or new checkout → payment success.
3. Set `status=ACTIVE`, new period dates, log `REACTIVATED`.

**API endpoints:** Cron internal; `POST /owners/me/subscription/renew` for reactivation.

**DB writes:** `owner_subscriptions`, `subscription_events`.

**Frontend**

- Global banner: “Your subscription expired on {date}. Renew to continue.”
- `OwnerRoute`: redirect to subscription page except allowlisted routes (`/owner/settings/subscription`, `/login`, logout).

**Edge cases**

- Expired owner data retained; no tenant data deletion.
- Admin can comp-extend period without payment (`ADMIN_OVERRIDE`).

**Acceptance criteria**

- [ ] Expired owner cannot create properties/tenants/check-ins.
- [ ] Renewal restores full access without re-signup.
- [ ] Grace period prevents immediate expire on first failed payment.

---

## 9. Implementation phases

### Phase 1 — Foundation

- Prisma models + migration.
- Create `OwnerSubscription` on signup provision.
- Manual bypass for seed/admin owners.
- `GET /owners/me/subscription`.
- Owner subscription read-only UI.

### Phase 2 — Renewal

- Implement chosen billing model (Razorpay Subscriptions recommended).
- Webhooks + daily cron for period checks.
- `past_due`, grace, renewal invoices.
- `POST /owners/me/subscription/renew` (orders path).

### Phase 3 — Plan changes

- Upgrade + downgrade APIs and UI.
- Enforce limits in `property.service.ts`.
- Scheduled downgrade at period end.

### Phase 4 — Cancellation & expiry

- Cancel at period end.
- Access gating in backend guards + `OwnerRoute`.
- Expired banner and reactivation flow.

### Phase 5 — Admin & ops

- Admin subscription list and per-owner override.
- Dashboard metrics (`subscription_breakdown` extension).
- Dunning emails (optional).

---

## 10. Configuration

Add to root `.env` / Azure app settings (see [RAZORPAY_SETUP.md](../RAZORPAY_SETUP.md)):

```env
# Existing signup payment
SIGNUP_PAYMENT_MODE=razorpay
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# Subscription lifecycle (new)
SUBSCRIPTION_DEFAULT_BILLING_MODEL=subscriptions   # or orders
SUBSCRIPTION_GRACE_DAYS=3
RAZORPAY_SUBSCRIPTION_WEBHOOK_SECRET=             # optional separate secret
```

Production validation (`production-security.ts`): if `SUBSCRIPTION_DEFAULT_BILLING_MODEL=subscriptions`, require Razorpay keys and webhook secret.

---

## 11. Testing checklist

| Stage | Unit | Integration | Manual (Razorpay test) |
|-------|------|-------------|------------------------|
| Purchase | Provision creates subscription | Signup E2E | Test card checkout |
| Renewal | Period extension logic | Webhook handler | Subscription charge sim |
| Upgrade | Limit validation | Plan change API | — |
| Downgrade | Scheduled apply job | Downgrade when over limit blocked | — |
| Cancellation | Status transitions | Cancel + access until end | — |
| Expire | Grace → expired cron | Gated API 403 | — |

---

## 12. Key file references (implementation)

| Area | Path |
|------|------|
| Schema (today) | `stayid-backend/prisma/schema.prisma` |
| Signup provision | `stayid-backend/src/modules/signup/services/signup.service.ts` |
| Razorpay orders | `stayid-backend/src/modules/signup/services/payment.service.ts` |
| Plan catalog | `stayid-backend/src/modules/signup/services/subscription-plan.service.ts` |
| Public signup API | `stayid-backend/src/modules/signup/controllers/public-signup.controller.ts` |
| Admin plans | `stayid-backend/src/modules/admin/services/admin-subscription.service.ts` |
| Property limits | `stayid-backend/src/modules/property/services/property.service.ts` |
| Owner route guard | `frontend/dashboard/src/components/auth/OwnerRoute.tsx` |
| Signup UI | `frontend/dashboard/src/features/signup/OwnerSignupPage.tsx` |
| Landing / FAQ | `frontend/dashboard/src/features/marketing/LandingPage.tsx` |

---

## 13. Open product decisions (resolve before Phase 3+)

1. **Proration on upgrade** — charge full delta vs Razorpay proration API.
2. **Renew clears cancel** — if owner renews while `cancelling`, auto-uncancel (recommended: yes).
3. **Sub-owner access to billing** — include subscription page in sub-owner `billing` module?
4. **Enterprise plans** — separate workflow; no self-serve subscription record.

---

*Last updated: implementation spec for Workflow 3. Code changes follow this document in phased PRs.*
