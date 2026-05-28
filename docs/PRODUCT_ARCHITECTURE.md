# StayID Product Architecture

> **Living document** — maps the full PG OS + trust platform vision to what is shipped, scaffolded, and planned.  
> **Last updated:** May 2026 · **Schema version:** 53 Prisma models across 10 PostgreSQL schemas

StayID is a **PG / Hostel Property Management Operating System** combined with **tenant identity and trust infrastructure**. Owners get tenant management, occupancy, payments, and (planned) automation in one product. Admins get platform oversight, fraud tools, and a full database browser.

**Positioning:** ERP for PGs/hostels + tenant trust layer + operational automation system.

---

## 0. Status at a glance

| Layer | Shipped | Partial | Not started |
| --- | --- | --- | --- |
| **Database** | 53 models across 10 schemas | — | Summary/analytics views |
| **Backend APIs** | Identity, property, stay, payments, dashboard, admin, billing, operations, automation, communication, audit, threat (+ investigations) | Checkout UI stages, receipt PDF | Payment gateway, cron workers |
| **Owner UI** | 23 live screens | Receipts (placeholder) | Full checkout stepper, automation builder |
| **Admin UI** | 5 live screens (incl. audit logs) | 5 scaffold screens | Grafana |
| **Async / workers** | RabbitMQ publish helper | Notification stubs | Cron, consumers, delivery |
| **Monitoring** | `/health`, `/metrics`, HTTP counters, access logs | — | Grafana, Sentry |

**Apply new schemas locally:** stop `npm run dev`, then `cd stayid-backend && npx prisma db push && npm run db:seed`. See [NEXT_STEPS.md](./NEXT_STEPS.md).

---

## 1. Product vision

One platform that handles:

| Pillar | Purpose | Today |
| --- | --- | --- |
| **Identity** | Aadhaar-backed tenant registry, verification, reputation | ✅ Live |
| **Trust** | Fraud reporting, investigations, risk scoring | ✅ Reports + investigation CRUD |
| **Operations** | Rooms, beds, occupancy, check-in/out, complaints, maintenance | ✅ Live APIs + owner UI |
| **Payments** | Rent ledger, invoices, tokens, refunds | 🔶 v1 Payment + billing APIs; gateway pending |
| **Automation** | Rules CRUD, scheduled list, logs | 🔶 APIs live; no cron/workers/delivery |
| **Monitoring** | Dashboards, audit, access logs, Prometheus | 🔶 Grafana/Sentry pending |

---

## 2. Architecture layers

```mermaid
flowchart TB
  subgraph clients [Clients]
    OwnerDash[Owner Dashboard]
    AdminDash[Admin Dashboard]
    TenantApp[Tenant App - future]
  end

  subgraph api [stayid-backend - Modular Monolith]
    Gateway[API Gateway / Guards]
    Identity[Identity Module ✅]
    Property[Property Module ✅]
    Stay[Stay Module ✅]
    Billing[Billing Module ✅]
    Operations[Operations Module ✅]
    Automation[Automation Module 🔶]
    Communication[Communication Module ✅]
    Threat[Threat Module ✅]
    Dashboard[Dashboard Module ✅]
    Admin[Admin Module ✅]
  end

  subgraph async [Async Layer ❌ planned]
    Cron[Cron Scheduler]
    Workers[Queue Workers]
    Notify[Notification Delivery]
  end

  subgraph data [Data]
    PG[(PostgreSQL - 10 schemas)]
    Redis[(Redis optional)]
    MQ[(RabbitMQ optional)]
    S3[(S3 Documents)]
  end

  OwnerDash --> Gateway
  AdminDash --> Gateway
  Gateway --> Identity & Property & Stay & Billing & Operations & Automation & Communication & Threat & Dashboard & Admin
  Automation --> Cron
  Automation --> Workers
  Workers --> MQ
  Workers --> Notify
  Identity & Property & Stay & Billing & Operations & Automation & Communication --> PG
  Workers --> Redis
  Identity --> S3
```

**Legend:** ✅ live API · 🔶 partial (no workers/delivery) · ❌ not built

**Current runtime:** Modular monolith + PostgreSQL. RabbitMQ/Redis optional (publish-only today). See [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## 3. What exists today (do not replace — extend)

### 3.1 Database — production schemas (live data)

| Schema | Models | Status |
| --- | --- | --- |
| `auth` | Role, Permission, RolePermission, UsersAuth, UserRole, Session | ✅ Used |
| `identity` | User, Document, Contact, Verification, UserReputation, ActiveStayStatus | ✅ Used |
| `property` | Owner, OwnerSettings, Property, Room, **Bed**, AmenityCatalog, PropertyAmenity, Occupancy | ✅ Used |
| `stay` | Stay (+ optional `bedId`), Payment, Deposit, CoTenantFeedback | ✅ Used |
| `threat` | FraudReport, Investigation, RiskEvent | ✅ Used |
| `audit` | AuditLog, AccessLog | ✅ Used (interceptors + check-in/out) |

### 3.2 Database — platform schemas (APIs live)

| Schema | Models | Seeded |
| --- | --- | --- |
| `billing` | RentInvoice, PaymentTransaction, TokenAmount, Refund, Penalty, PaymentReminder, Receipt | — |
| `operations` | ComplaintCategory, Complaint, ComplaintUpdate, MaintenanceRequest, EscalationLog | ✅ Categories in `seed.ts` |
| `automation` | NotificationTemplate, AutomationRule, ScheduledNotification, NotificationLog, ReminderSetting | — |
| `communication` | Announcement, Message, Chat, ChatMessage, EmailLog, SmsLog, PushLog | — |

**Migration rule:** `stay.Payment` and `stay.Deposit` remain the **v1 ledger**. Billing tables extend — never replace — current payment flows.

ER detail: [database/platform-modules.md](database/platform-modules.md)

### 3.3 Backend APIs (live)

| Domain | Key endpoints | Notes |
| --- | --- | --- |
| Auth | `POST /auth/login`, `GET /auth/me` | JWT + permission RBAC |
| Identity | `POST /identity/aadhaar-search`, tenants CRUD, summary | Sync reputation recalc |
| Property | `/properties`, rooms, amenities, `/owners/me/*`, rooms-detailed, occupancy-detail | Owner-scoped; full CRUD + delete |
| Stay | `POST /stays/checkin`, checkout request/complete, `GET /stays` | Occupancy + bed writes on check-in/out |
| Payments | `GET/POST/PATCH /payments` | Ledger-style; types RENT, PENALTY, etc. |
| Billing | `GET/POST /billing/invoices`, `/tokens`, `/refunds` | Owner-scoped |
| Operations | `/operations/complaint-categories`, `/complaints`, `/maintenance` | Owner-scoped |
| Automation | `GET/POST/PATCH /automation/rules`, `/scheduled`, `/logs` | CRUD only; no engine |
| Communication | `GET/POST /communication/announcements` | Owner-scoped |
| Property beds | `GET/POST/PATCH/DELETE /properties/:id/rooms/:roomId/beds(/:bedId)` | Bed CRUD + status toggle |
| Dashboard | `GET /dashboard/owner`, `/owner/reports`, `/admin` | KPIs + trends |
| Threat | `GET/POST /threat/fraud-reports`, `/investigations`, fraud summary | Investigation CRUD |
| Audit | `GET /audit/logs`, `/audit/access-logs` | Admin permission |
| Admin | `/admin/owners`, `/admin/db/tables`, `/admin/db/:tableKey` | Provisioning + DB browser |

### 3.4 Owner dashboard

#### Live (API connected)

| Screen | Route |
| --- | --- |
| Dashboard home | `/owner` |
| Add / Register tenant (incl. Aadhaar search) | `/owner/tenants/register` |
| Manage tenants | `/owner/tenants` |
| Tenant profile | `/owner/tenants/:userId` |
| Pending check-ins | `/owner/pending-checkins` |
| Check-in | `/owner/check-in` |
| Check-out | `/owner/checkout` |
| Properties | `/owner/properties` |
| Rooms | `/owner/rooms` |
| Amenities | `/owner/amenities` |
| Stay history | `/owner/stay-history` |
| Payments | `/owner/payments` |
| Reports & analytics | `/owner/reports` |
| Profile / settings | `/owner/account/*` |
| Fraud report | `/owner/fraud-report` |
| Bed allocation | `/owner/beds` |
| Occupancy | `/owner/occupancy` |
| Tokens & deposits | `/owner/tokens-deposits` |
| Complaints | `/owner/complaints` |
| Maintenance | `/owner/maintenance` |
| Automation rules | `/owner/automation` |
| Notification center | `/owner/notifications` |
| Communication center | `/owner/communication` |

#### Partial (route live, limited functionality)

| Screen | Route | Gap |
| --- | --- | --- |
| Receipts | `/owner/receipts` | PDF generation not built |
| Check-out | `/owner/checkout` | UI skips some `CheckoutStage` steps |

### 3.5 Admin dashboard

| Screen | Route | Status |
| --- | --- | --- |
| Overview | `/admin` | ✅ Live |
| Database browser | `/admin/database` | ✅ Live — all 53 tables, searchable, grouped |
| PG owners | `/admin/owners` | ✅ Live |
| Fraud investigations | `/admin/fraud` | ✅ Live list |
| Audit logs | `/admin/audit` | ✅ Live — `/audit/logs` |
| Threat, verification, analytics, risk, moderation | `/admin/*` | 🔶 Scaffold |

DB browser groups: Auth, Identity, Property, Stay, **Billing**, **Operations**, **Automation**, **Communication**, Threat, Audit.

### 3.6 Infrastructure

| Component | Path | Status |
| --- | --- | --- |
| RabbitMQ publisher | `stayid-backend/src/queue/queue.ts` | Publish-only; no consumers |
| Prometheus | `monitoring/metrics/` + interceptors | ✅ HTTP counters wired |
| Access logs | `AccessLogInterceptor` | ✅ Writes on each request |
| Audit writes | `AuditService` | ✅ Check-in/out + extensible |
| Health / metrics | `GET /health`, `GET /metrics` | ✅ |
| Prisma client link | `scripts/link-prisma-client.mjs` | Windows workspace IDE fix |

---

## 4. Gap analysis vs full vision

Legend: ✅ Exists · 🔶 Partial · 📋 Schema/UI shell · ❌ Missing

### 4.1 Property OS features (20-item checklist)

| # | Feature | Status | Next step |
| --- | --- | --- | --- |
| 1 | Room management | ✅ | — |
| 2 | Bed allocation | ✅ | — |
| 3 | Occupancy tracking | ✅ | Historical analytics |
| 4 | Tenant lifecycle | 🔶 | Formal FSM beyond stay status |
| 5 | Check-in automation | 🔶 | Trigger automation on check-in |
| 6 | Checkout automation | 🔶 | Wire UI to all `CheckoutStage` steps |
| 7 | Payment tracking | ✅ | v1 ledger sufficient for now |
| 8 | Rent collection monitoring | 🔶 | Overdue engine + RentInvoice |
| 9 | Token amount management | ✅ | `/billing/tokens` + UI |
| 10 | Deposit tracking | 🔶 | Refund API live; full workflow partial |
| 11 | Complaint management | ✅ | `/operations/complaints` |
| 12 | Maintenance requests | ✅ | `/operations/maintenance` |
| 13 | Automated tenant messaging | 🔶 | Announcements live; workers pending |
| 14 | Due date reminders | ❌ | Cron + AutomationRule engine |
| 15 | Pending payment alerts | 🔶 | Expand dashboard alerts |
| 16 | Auto-generated receipts | 📋 | Receipt PDF worker |
| 17 | Owner analytics | 🔶 | More KPIs on `/owner/reports` |
| 18 | Late payment tracking | 📋 | Penalty rules + automation |
| 19 | Automated escalation | 📋 | EscalationLog + workers |
| 20 | Tenant communication center | 🔶 | Announcements live; chat/messages pending |

### 4.2 Automation engine (target — not built)

```mermaid
sequenceDiagram
  participant Cron as Cron Scheduler
  participant Engine as Automation Engine
  participant Rules as automation_rules
  participant Queue as RabbitMQ
  participant Worker as Notification Worker
  participant Channels as SMS Email WhatsApp Push
  participant Logs as notification_logs

  Cron->>Engine: Tick (every minute)
  Engine->>Rules: Load due rules + reminders
  Engine->>Queue: Enqueue notification jobs
  Worker->>Queue: Consume
  Worker->>Channels: Deliver
  Worker->>Logs: Record delivery status
```

**Example — rent reminder for Rahul, Room 203, due 5 June:**

1. Cron finds `AutomationRule` (`RENT_DUE_BEFORE`, offset −3 days)
2. Creates `ScheduledNotification` for tenant channels per `OwnerSettings` + `ReminderSetting`
3. Worker sends WhatsApp / SMS / email / push (owner-configured)
4. Logs to `NotificationLog`, `SmsLog`, `EmailLog`, `PushLog`
5. Surfaces in `/owner/notifications` and dashboard alerts

**Build order:** `@nestjs/schedule` → worker process → channel adapters → rules UI.

### 4.3 Core workflows

#### Check-in (live — extend)

```
Aadhaar search → Register tenant → Select property/room[/bed] → POST /stays/checkin
  → Creates Stay, Deposit, ActiveStayStatus, Occupancy
  → Optional bed mark OCCUPIED; initial RENT Payment if monthlyRent set
  → AuditLog entry
```

#### Checkout (partial)

```
POST /stays/:id/checkout/request   ✅ API exists, UI skips some stages
  → Dues review (Payment + future RentInvoice)
  → Room inspection (checkoutWorkflowState JSON)
  → Deposit refund (Refund record)
  → Co-tenant feedback → reputation
  → POST /stays/:id/checkout/complete
  → Closes Occupancy, frees Bed ✅
```

#### Complaint (live)

```
Create Complaint (category from seed) → Assign → ComplaintUpdate timeline
  → Optional EscalationLog → Resolve → Notify via automation (pending workers)
```

---

## 5. Frontend architecture

### 5.1 Owner navigation (as implemented)

See `frontend/dashboard/src/features/owner/config/navigation.ts`.

| Section | Items |
| --- | --- |
| Dashboard | Dashboard |
| Tenant Management | Register, Manage, Pending check-ins, Check-in, Check-out |
| Property Management | Properties, Rooms, Bed allocation, Occupancy, Amenities |
| Payments & Billing | Payments, Tokens & deposits, Receipts* |
| Operations | Complaints, Maintenance |
| Automation & Comms | Automation rules, Notification center, Communication center |
| History & Reports | Stay history, Reports, Fraud report |
| Account | Profile, Settings, Logout |

\* = partial or planned (`Receipts` only)

### 5.2 Admin navigation

Overview · Database · PG owners · Fraud · Audit · Threat* · Verification* · Properties* · Analytics* · Risk* · Moderation*

### 5.3 Design system

- White background, blue/teal brand (`tailwind.config.ts`)
- Primitives: `Button`, `Card`, `Badge`, `Input`, `DataTable`, `WorkflowStepper`
- Layouts: `OwnerShellLayout`, `AdminShellLayout`, `PageHeader`, `StatCard`
- Motion: Framer Motion page transitions, sidebar indicators

Full route map: [FRONTEND_ARCHITECTURE.md](./FRONTEND_ARCHITECTURE.md)

---

## 6. Backend modules

| Module | Path | Status |
| --- | --- | --- |
| `auth` | `modules/auth/` | ✅ |
| `identity` | `modules/identity/` | ✅ |
| `property` | `modules/property/` | ✅ (+ beds API) |
| `stay` | `modules/stay/` | ✅ |
| `dashboard` | `modules/dashboard/` | ✅ |
| `threat` | `modules/threat/` | ✅ (+ investigations) |
| `admin` | `modules/admin/` | ✅ (+ DB browser) |
| `billing` | `modules/billing/` | ✅ |
| `operations` | `modules/operations/` | ✅ |
| `automation` | `modules/automation/` | 🔶 CRUD only |
| `communication` | `modules/communication/` | ✅ |
| `audit` | `modules/audit/` | ✅ |

Pattern: **Controller → Service → Repository → PrismaService**

---

## 7. API roadmap (remaining)

### Billing — not yet implemented

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/billing/invoices/:id/receipt` | Receipt PDF |
| GET | `/billing/transactions` | Payment transaction ledger |
| GET | `/billing/reminders` | Upcoming/overdue reminders |

### Operations — not yet implemented

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/properties/:id/occupancy-summary` | ✅ Live on property controller |

### Automation — not yet implemented

| Method | Path | Purpose |
| --- | --- | --- |
| GET/POST | `/automation/templates` | Notification templates |
| GET/PATCH | `/automation/reminder-settings` | Per-property reminder config |
| — | Cron + worker process | Rule evaluation + delivery |

### Communication — not yet implemented

| Method | Path | Purpose |
| --- | --- | --- |
| GET/POST | `/communication/messages` | Direct messages |
| GET/POST | `/communication/chats` | Chat threads |

### Threat — implemented

| Method | Path | Purpose |
| --- | --- | --- |
| GET/POST/PATCH | `/threat/investigations` | Investigation workflow |

---

## 8. Analytics targets (owner + admin)

| Metric | Source (target) | Today |
| --- | --- | --- |
| Occupancy % | `Occupancy` + active stays | 🔶 Dashboard KPI |
| Active tenants | `ActiveStayStatus` | ✅ |
| Payment collection rate | `Payment` + `RentInvoice` | 🔶 Partial |
| Pending / overdue payments | `Payment.dueAt`, reminders | 🔶 Partial |
| Revenue analytics | `dashboard/owner/reports` | ✅ |
| Fraud analytics | `FraudReport` aggregates | 🔶 Admin overview |
| Complaint analytics | `Complaint` by status | ❌ |
| Tenant retention / avg stay | Stay history aggregates | ❌ |

---

## 9. Performance strategy

| Concern | Approach |
| --- | --- |
| Aadhaar lookup | Hash index on `aadhaar_hash`; encrypted storage |
| Occupancy | `ActiveStayStatus` for hot path; `Occupancy` for history |
| Dashboards | Aggregates in `dashboard.service`; cache 5 min (Redis later) |
| Automation | Batch cron; idempotent job IDs; queue fan-out |
| DB browser | Paginated admin reads; no full-table scans in owner APIs |
| Scale path | Read replicas → partition audit → extract workers |

---

## 10. Monitoring & deployment

| Layer | Target | Today |
| --- | --- | --- |
| API latency | Prometheus `stayid_http_*` | ✅ Instrumented |
| Queue / workers | `stayid_jobs_*` | ❌ |
| Notifications | `stayid_notifications_*` | ❌ |
| Dashboards | Grafana | ❌ |
| Errors | Sentry + structured JSON logs | ❌ |
| Deploy | API + worker containers, PG 15+, RabbitMQ, Redis, S3 | See [PRODUCTION.md](./PRODUCTION.md) |

---

## 11. Implementation phases

### Phase 1 — Foundation ✅

- [x] Core identity, property, stay, payments, dashboards
- [x] Admin DB browser (all tables, per-table search)
- [x] Prisma platform schemas (billing, operations, automation, communication, beds)
- [x] Complaint categories seed
- [x] `prisma db push` on dev environments

### Phase 2 — Operations ✅ (mostly)

- [x] Occupancy writes on check-in/out
- [x] Bed CRUD + allocation UI
- [x] Complaint + maintenance HTTP modules + owner UI
- [ ] Full checkout workflow (UI ↔ all API stages)

### Phase 3 — Billing 🔶

- [x] Token/refund APIs + owner UI
- [ ] RentInvoice generation from stays (API exists; automation pending)
- [ ] Receipts (PDF + S3)
- [ ] Payment gateway (e.g. Razorpay)

### Phase 4 — Automation ❌

- [ ] `@nestjs/schedule` + worker container
- [ ] RabbitMQ consumers + retry
- [ ] Channel providers (SMS, email, WhatsApp, push)
- [x] Automation rules + notification center UI (CRUD only)

### Phase 5 — Analytics & platform 🔶

- [ ] Expanded analytics (retention, complaints, fraud trends)
- [ ] Grafana dashboards
- [x] Investigation workflow API
- [x] Admin audit logs page
- [x] AccessLog / AuditLog middleware
- [ ] Remaining admin scaffold pages → live

---

## 12. Related documents

| Document | Contents |
| --- | --- |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Runtime, schemas, scaling |
| [FRONTEND_ARCHITECTURE.md](./FRONTEND_ARCHITECTURE.md) | Routes, components, live vs planned screens |
| [BACKEND_STRUCTURE.txt](./BACKEND_STRUCTURE.txt) | Module tree + API highlights |
| [database/platform-modules.md](database/platform-modules.md) | New schema ER + indexes |
| [database/workflows.md](database/workflows.md) | Business flows |
| [NEXT_STEPS.md](./NEXT_STEPS.md) | Local dev + `db push` |
| [DEV_CREDENTIALS.md](./DEV_CREDENTIALS.md) | Seed logins |
| [PRODUCTION.md](./PRODUCTION.md) | Deploy checklist |
| [SOLID_REVIEW.md](./SOLID_REVIEW.md) | SOLID principles review + production backlog |

---

## 13. Principles

1. **Extend, don't rewrite** — v1 `Payment` / `Deposit` / `Stay` stay; new tables augment.
2. **Modular monolith first** — extract services only when load demands.
3. **Automation is async** — never block HTTP on SMS/email/WhatsApp delivery.
4. **Owner-scoped by default** — filter by `ownerId`; admin bypasses via `isAdmin()`.
5. **Audit financial & trust actions** — write `AuditLog` on money and fraud events.
6. **Schema before API before UI** — platform tables landed first; wire modules in phase order.
