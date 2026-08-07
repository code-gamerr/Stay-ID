# nexStayIn System Architecture

nexStayIn v1 runs as a **modular monolith** (not microservices): `stayid-backend/` (NestJS + Prisma), one PostgreSQL database, logical schemas. Local dev: `npm run dev`.

**Full product vision and gap analysis:** [PRODUCT_ARCHITECTURE.md](./PRODUCT_ARCHITECTURE.md)

## Runtime

```mermaid
flowchart TB
  Owner[React Dashboard]
  API[stayid-backend API]
  PG[(PostgreSQL)]
  S3[(AWS S3)]
  Redis[(Redis optional)]
  MQ[(RabbitMQ optional)]
  Workers[Workers + Cron - planned]

  Owner --> API
  API --> PG
  API --> S3
  API --> Redis
  API --> MQ
  MQ --> Workers
  Workers --> PG
```

## Logical Schemas

| Schema | Responsibility | Status |
| --- | --- | --- |
| `identity` | Tenants, encrypted Aadhaar, verification, reputation | ✅ Live |
| `property` | Owners, properties, rooms, beds, amenities, occupancy | 🔶 Beds schema added |
| `stay` | Stays, checkout workflow, payments, deposits, feedback | ✅ Live |
| `billing` | Invoices, transactions, tokens, refunds, penalties, receipts | 📋 Schema only |
| `operations` | Complaints, maintenance, escalations | 📋 Schema only |
| `automation` | Rules, scheduled notifications, templates, logs | 📋 Schema only |
| `communication` | Messages, announcements, chats, delivery logs | 📋 Schema only |
| `threat` | Fraud reports, investigations, risk events | 🔶 Partial API |
| `auth` | Login principals, roles, permissions, sessions | ✅ Live |
| `audit` | Audit logs and access logs | 🔶 Schema only |

## Scaling Path

1. Add read replicas for dashboard summary views.
2. Partition audit, access, and stay-history logs by month.
3. Move reputation recalculation and notification delivery to queue workers.
4. Extract services only after operational load and team size justify it.

See [database/platform-modules.md](database/platform-modules.md) for new module ER details.
