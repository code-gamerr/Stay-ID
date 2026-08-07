# nexStayIn Frontend Architecture

Dashboards only (owner + admin). Mobile tenant app is deferred.

**Product vision & screen roadmap:** [PRODUCT_ARCHITECTURE.md](./PRODUCT_ARCHITECTURE.md)

## Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- TanStack Query (server state)
- Zustand (session / role)
- React Router 6 (feature routes)

## Layout

```
frontend/dashboard/src/
  app/           App shell, router
  routes/        Owner & admin route trees
  features/      Feature pages (owner/*, admin/*, auth/*)
  components/
    ui/          Design system primitives
    layout/      DashboardLayout, PageHeader
    domain/      TrustScore, TenantSummaryCard
  design-system/ Tokens
  hooks/         API hooks
  lib/           axios client, cn()
  store/         session (JWT + role)
  types/         Shared TS types
```

## Owner UI

Owner routes use `OwnerShellLayout`: sidebar sections (tenant, property, billing, operations, automation, history, account).

### Live screens (API connected)

| Screen | Route | API |
| --- | --- | --- |
| Dashboard home | `/owner` | `GET /dashboard/owner` |
| Register / Add tenant | `/owner/tenants/register` | `POST /identity/aadhaar-search`, `POST /identity/tenants` |
| Manage tenants | `/owner/tenants` | `GET /stays` |
| Tenant profile | `/owner/tenants/:userId` | `GET /identity/tenants/:id/summary` |
| Pending check-ins | `/owner/pending-checkins` | `GET /stays?status=RESERVED` |
| Check-in | `/owner/check-in` | `POST /stays/checkin` |
| Check-out | `/owner/checkout` | `POST /stays/:id/checkout/*` |
| Properties | `/owner/properties` | `GET/POST/PATCH /properties` |
| Rooms | `/owner/rooms` | `GET/POST/PATCH/DELETE /properties/:id/rooms` |
| Amenities | `/owner/amenities` | amenities catalog + property amenities |
| Payments | `/owner/payments` | `GET/POST/PATCH /payments` |
| Stay history | `/owner/stay-history` | `GET /stays` |
| Reports | `/owner/reports` | `GET /dashboard/owner/reports` |
| Account | `/owner/account/*` | owner profile + settings |
| Fraud report | `/owner/fraud-report` | `POST /threat/fraud-reports` |

### Planned screens (nav + placeholder UI)

| Screen | Route | Phase |
| --- | --- | --- |
| Bed allocation | `/owner/beds` | 2 |
| Occupancy | `/owner/occupancy` | 2 |
| Tokens & deposits | `/owner/tokens-deposits` | 3 |
| Receipts | `/owner/receipts` | 3 |
| Complaints | `/owner/complaints` | 2 |
| Maintenance | `/owner/maintenance` | 2 |
| Automation rules | `/owner/automation` | 4 |
| Notification center | `/owner/notifications` | 4 |
| Communication center | `/owner/communication` | 4 |

## Admin journeys

| Screen | Route | Status |
| --- | --- | --- |
| Overview | `/admin` | ✅ Live |
| Database browser | `/admin/database` | ✅ Live |
| PG owners | `/admin/owners` | ✅ Live |
| Fraud investigations | `/admin/fraud` | ✅ Live |
| Threat, verification, analytics, audit, risk, moderation | `/admin/*` | Scaffold |

## Auth

- JWT attached via axios interceptor (`store/session.ts`)
- Global API guards on backend; dashboard login at `/login`
- Role toggle switches owner vs admin route trees (dev/demo UX)

## Design system

Primitives: `Button`, `Card`, `Badge`, `Input`, `Alert`, `DataTable`, `WorkflowStepper`.

Domain: `TrustScore`, `TenantSummaryCard`.

Tokens: `design-system/tokens.ts` + Tailwind theme extension in `tailwind.config.ts`.
