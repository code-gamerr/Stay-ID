# nexStayIn

**Centralized tenant identity, stay lifecycle, and trust infrastructure for PGs, hostels, and co-living operators.**

nexStayIn gives property operators one place to register tenants (including Aadhaar-backed identity), manage rooms and occupancy, run check-in/check-out, track payments, and give platform admins visibility into fraud, verification, and signups. The product ships as a **monorepo**: a NestJS API, a React dashboard (marketing landing + owner + admin consoles), and PostgreSQL.

---

## Table of contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Repository structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Local URLs](#local-urls)
- [Dev accounts](#dev-accounts)
- [End-to-end workflows](#end-to-end-workflows)
- [Owner self-serve signup](#owner-self-serve-signup)
- [Scripts reference](#scripts-reference)
- [API documentation](#api-documentation)
- [Database](#database)
- [Testing](#testing)
- [Production deployment](#production-deployment)
- [Documentation](#documentation)
- [Security](#security)
- [Troubleshooting](#troubleshooting)

---

## Features

### PG owner dashboard

| Area | Capabilities |
| --- | --- |
| **Tenants** | Aadhaar search, manual registration, document upload, tenant profiles |
| **Stays** | Check-in, check-out, pending check-ins, stay history |
| **Property** | Properties, rooms, beds, occupancy, amenities |
| **Money** | Rent payments, tokens & deposits, receipts |
| **Operations** | Complaints, maintenance (UI + schema; APIs evolving) |
| **Trust** | Fraud reports, reputation context on tenants |
| **Account** | Profile, password, optional 4-digit PIN for faster re-login |

### Platform admin console

| Area | Capabilities |
| --- | --- |
| **Owners** | Create PG owner accounts and share credentials |
| **Signups** | Monitor self-serve signups and sales leads |
| **Trust & safety** | Fraud investigations, threat monitoring, verification queues |
| **Platform** | Analytics, audit logs, database browser, moderation |

### Public marketing site

- Landing page with pricing, feature sections, and CTAs
- Owner signup (Razorpay or mock payments in dev)
- Contact sales lead capture (optional Google Sheets sync)

### Core platform guarantees

- **One Aadhaar → one tenant identity** (HMAC hash lookup; optional field encryption)
- **Stay lifecycle** as the source of truth in `stay.stays`
- **Role-based access**: platform admin vs PG owner; owner data scoped by `ownerId`
- **JWT sessions** with refresh tokens and permission guards on protected routes

---

## Architecture

nexStayIn v1 is a **modular monolith** (not microservices): one API process, one PostgreSQL database, logical schemas per domain.

```mermaid
flowchart TB
  subgraph Client
    Web[React dashboard<br/>Vite · port 5173]
  end

  subgraph Backend
    API[NestJS API<br/>port 3000]
  end

  subgraph Data
    PG[(PostgreSQL)]
    S3[(AWS S3<br/>optional)]
    Redis[(Redis<br/>optional)]
    MQ[(RabbitMQ<br/>optional)]
  end

  Web -->|REST /api/v1| API
  API --> PG
  API -.-> S3
  API -.-> Redis
  API -.-> MQ
```

| PostgreSQL schema | Responsibility | Status |
| --- | --- | --- |
| `identity` | Tenants, Aadhaar, verification, documents | Live |
| `property` | Owners, properties, rooms, beds, amenities | Live |
| `stay` | Stays, check-in/out, payments, deposits | Live |
| `auth` | Users, roles, permissions, sessions, owner PIN | Live |
| `threat` | Fraud reports, investigations | Partial |
| `billing`, `operations`, `automation`, `communication`, `audit` | Extended platform modules | Schema + partial APIs |

Details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/PRODUCT_ARCHITECTURE.md`](docs/PRODUCT_ARCHITECTURE.md)

---

## Tech stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite 7, Tailwind CSS, TanStack Query, Zustand, React Router 6, Framer Motion |
| **Backend** | NestJS 11, Prisma 6, Passport JWT, class-validator, Swagger |
| **Database** | PostgreSQL 16+ (multi-schema) |
| **Payments** | Razorpay (owner signup subscriptions) |
| **Monorepo** | npm workspaces (`stayid-backend`, `frontend/dashboard`) |

Local development does **not** require Docker. Redis and RabbitMQ are optional for future workers.

---

## Repository structure

```
nexStayIn/
├── .env                    # Single env file (gitignored) — see scripts/env.template
├── package.json            # Root scripts: dev, setup, db:init
├── scripts/                # env setup, Prisma helpers, Postgres bootstrap
├── stayid-backend/         # NestJS API + Prisma schema
│   ├── prisma/
│   └── src/modules/        # auth, identity, property, stay, signup, admin, threat, …
├── frontend/dashboard/     # React app (landing, owner, admin)
│   └── src/features/
├── mobile/                 # Expo React Native tenant app (separate from web workspaces)
└── docs/                   # Architecture, production, integrations
```

---

## Prerequisites

- **Node.js** 20 or newer
- **npm** 9+ (comes with Node)
- **PostgreSQL** 16+ running locally (Windows service, Homebrew, or Docker)

---

## Getting started

All commands run from the **repository root**.

### 1. Clone and install

```bash
git clone <your-repo-url> nexStayIn
cd nexStayIn
npm install
```

### 2. Environment file

Copy the template to a root `.env` (never commit this file):

```bash
npm run env:setup
```

Edit `.env` — at minimum set `DATABASE_URL`, `JWT_SECRET`, and the `SEED_*` passwords you want for local logins. See [Environment variables](#environment-variables).

### 3. PostgreSQL (one-time)

**Windows (recommended):**

```powershell
npm run db:init
```

Enter the **postgres** superuser password when prompted. This creates the `stayid` user and `stayid` database matching `scripts/env.template`.

**macOS / Linux (manual):**

```bash
psql -U postgres -c "CREATE USER stayid WITH PASSWORD 'stayid';"
psql -U postgres -c "CREATE DATABASE stayid OWNER stayid;"
```

If `db:init` fails with authentication errors, fix the postgres superuser password in pgAdmin or your OS Postgres config, then retry.

### 4. Schema and seed (one-time)

```bash
npm run setup
```

Runs Prisma `generate`, `db push`, and seeds platform admin + demo PG owner from `SEED_*` in `.env`.

### 5. Start development servers

```bash
npm run dev
```

Wait for:

- `nexStayIn API` on **http://localhost:3000**
- Vite on **http://localhost:5173**

**First-time checklist:** [`docs/NEXT_STEPS.md`](docs/NEXT_STEPS.md)

---

## Environment variables

There is **one** `.env` at the repo root. Both the API and the Vite dashboard read it (API via Nest `ConfigModule`, dashboard via `VITE_*` keys).

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | API port (default `3000`) |
| `JWT_SECRET` | Access token signing (use a long random value in production) |
| `JWT_EXPIRES_IN` | Access token TTL (e.g. `15m`) |
| `CORS_ORIGIN` | Allowed dashboard origins (comma-separated) |
| `AADHAAR_HASH_SECRET` | HMAC for Aadhaar lookup |
| `AADHAAR_ENCRYPTION_KEY_BASE64` | Optional AES key for stored Aadhaar |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Bootstrap admin (run `npm run setup`) |
| `SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD` | Demo PG owner |
| `VITE_API_URL` | Dashboard → API base (default `http://localhost:3000/api/v1`) |
| `APP_PUBLIC_URL` | Public URL for signup credential links |
| `SIGNUP_PAYMENT_MODE` | `razorpay` or `mock` |
| `RAZORPAY_*` | Razorpay keys and webhook secret |
| `SIGNUP_CREDENTIAL_SECRET` | Encrypts one-time passwords on credential delivery |
| `GOOGLE_SHEETS_*` | Optional signup/sales webhook |

Full template: [`scripts/env.template`](scripts/env.template)

Integration guides:

- Razorpay: [`docs/RAZORPAY_SETUP.md`](docs/RAZORPAY_SETUP.md)
- Google Sheets: [`docs/GOOGLE_SHEETS_SETUP.md`](docs/GOOGLE_SHEETS_SETUP.md)

---

## Local load balancing

Run `npm run dev:balanced` instead of `npm run dev` to start both Vite apps and two API workers. Use `npm run api:balanced` for the API alone. Stop any existing server on the same ports first. These commands compile the API once. Restart after backend changes.

Node distributes new TCP connections on loopback port 3000 across workers. Keep-alive requests can share one worker. Set `STAY_API_WORKERS` from 1 to 8 to change the count. Only slot 1 schedules reminders. The launcher replaces crashed workers with bounded retries. It does not replay interrupted requests or detect a hung worker.

Run `curl -i http://127.0.0.1:3000/api/v1/health` repeatedly with fresh connections and inspect `X-Stay-Worker`. Rate limits and metrics are per process, and each worker has its own database pool. This local launcher does not change Azure startup.

## Local URLs

| What | URL |
| --- | --- |
| Marketing / landing | http://localhost:5173/ |
| Owner login | http://localhost:5173/login |
| Owner signup | http://localhost:5173/signup?plan=growth |
| Admin console (hidden from public nav) | http://localhost:5173/console/access |
| Owner dashboard | http://localhost:5173/owner |
| Admin dashboard | http://localhost:5173/admin |
| API base | http://localhost:3000/api/v1 |
| Swagger UI | http://localhost:3000/api/docs |
| Health check | http://localhost:3000/api/v1/health |

---

## Dev accounts

After `npm run setup`, use the emails and passwords from:

**[`docs/DEV_CREDENTIALS.md`](docs/DEV_CREDENTIALS.md)**

Those values come from `SEED_*` in your `.env`. Re-run `npm run setup` after changing seed passwords.

> **Do not commit real passwords or production secrets.** `.env` is gitignored.

---

## End-to-end workflows

### Platform admin

```mermaid
sequenceDiagram
  participant A as Admin
  participant UI as Dashboard
  participant API as nexStayIn API
  participant DB as PostgreSQL

  A->>UI: Open /console/access
  UI->>API: POST /auth/login
  API->>DB: Validate admin user
  A->>UI: Admin → PG owners → Create owner
  UI->>API: POST /admin/owners
  API->>DB: Provision owner + auth
  A->>A: Share email/password with operator
```

1. Sign in at **Admin console** (`/console/access`).
2. **PG owners** → create owner (name, phone, email, password).
3. Share credentials with the property manager.
4. Use overview, fraud, verification, signups, and database tools as needed.

### PG owner (provisioned by admin)

1. Sign in at **Owner login** (`/login`).
2. **Properties** → manage PG (seed includes a demo property).
3. **Register tenant** → Aadhaar search or manual form + documents.
4. **Check-in** → assign room/bed; **Check-out** when the tenant leaves.
5. Use **Payments**, **Occupancy**, **Amenities**, **Reports**, and **Settings** (including optional PIN).

### Tenant identity flow (owner)

| Step | Route | API |
| --- | --- | --- |
| Search / register | `/owner/tenants/register` | `POST /identity/aadhaar-search`, `POST /identity/tenants` |
| Upload documents | Same wizard | `POST /identity/tenants/:userId/documents` |
| Check-in | `/owner/check-in` | `POST /stays/checkin` |
| Check-out | `/owner/checkout` | `POST /stays/:stayId/checkout/complete` |

More API ↔ screen mapping: [`docs/FRONTEND_ARCHITECTURE.md`](docs/FRONTEND_ARCHITECTURE.md)

---

## Owner self-serve signup

Owners can subscribe from the landing page without admin provisioning:

1. **Step 1** — Plan + contact details (saved as `OwnerSignup`, status `PENDING_PAYMENT`).
2. **Step 2** — Pay via Razorpay (or **mock** in local dev).
3. **After successful payment** — API provisions the owner account and returns a **one-time credentials URL** (password shown once; not emailed).

| Mode | `.env` | Notes |
| --- | --- | --- |
| **Razorpay** | `SIGNUP_PAYMENT_MODE=razorpay` + test/live keys | See [`docs/RAZORPAY_SETUP.md`](docs/RAZORPAY_SETUP.md) |
| **Mock** | `SIGNUP_PAYMENT_MODE=mock` | No real charge; completes signup locally |

> Login is **not** created until payment succeeds. If signup was started earlier with the same email, step 1 **resumes** the in-progress signup instead of failing.

Admins can still create owners manually under **Admin → PG owners**.

---

## Scripts reference

| Command | Description |
| --- | --- |
| `npm run dev` | API + dashboard (concurrently) |
| `npm run dev:api` | API only (watch mode) |
| `npm run dev:dashboard` | Vite frontend only |
| `npm run env:setup` | Copy `scripts/env.template` → `.env` if missing |
| `npm run setup` | Prisma generate + db push + seed |
| `npm run db:init` | Bootstrap Postgres user/db (Windows script) |
| `npm run db:init:trust` | Same with trust auth variant |
| `npm run build` | Production build (all workspaces) |
| `npm run lint` | ESLint across workspaces |
| `npm run test` | Backend and shared web Jest tests |

Backend-only (from `stayid-backend/` or via workspace):

| Command | Description |
| --- | --- |
| `npm run prisma:studio` | Prisma Studio GUI |
| `npm run prisma:push` | Push schema to DB |
| `npm run db:seed` | Re-run seed only |

---

## API documentation

With the API running, open **Swagger**:

**http://localhost:3000/api/docs**

Public routes (no JWT) include health, auth login/refresh, public signup, and sales contact. All owner/admin business routes require a Bearer token.

Response shape (success):

```json
{
  "success": true,
  "data": { },
  "timestamp": "2026-05-28T00:00:00.000Z"
}
```

---

## Database

- **ORM:** Prisma (`stayid-backend/prisma/schema.prisma`)
- **Local push:** `npm run setup` or `npm run prisma:push` in the backend workspace
- **Studio:** `npm run prisma:studio` (backend workspace)
- **Docs:** [`docs/DATABASE.md`](docs/DATABASE.md) · [`docs/database/`](docs/database/)

After pulling schema changes, stop `npm run dev`, then:

```bash
cd stayid-backend
npx prisma db push
npm run db:seed
```

---

## Testing

Run these checks from the repository root after installing the workspace dependencies. Mobile has a separate lockfile and needs its own install with `npm ci --prefix mobile`.

```bash
npm test
npm run lint
npm run build
npm --prefix mobile run typecheck
```

Jest runs the backend and shared web suites. They cover permission checks, reservation charges, activation, HTTP retries and check-in totals. The contract tests compare the dashboard preview against the API calculation. The repository tests use a mocked Prisma transaction client. They verify which writes share the callback. The [PostgreSQL suite](docs/STAY_INTEGRITY.md) verifies rollback and concurrent bookings against a disposable database. It does not call external payment providers.

### Where to make changes

- Keep web transport and response handling in [frontend/shared/web-api.ts](frontend/shared/web-api.ts). Each app supplies its own public routes, session store and expiry redirect in `src/lib/api.ts`. Mobile uses its own refresh-token storage.
- Both web apps import the shared toast provider, query defaults and font stacks from [frontend/shared](frontend/shared). The tenant portal opts into top placement. Keep app-specific color palettes in the respective Tailwind configs.
- [StayRepository](stayid-backend/src/modules/stay/repositories/stay.repository.ts) writes reservation charges and activates stays. Direct and reserved activation share the occupancy, active status, bed and first-rent writes. The service handles audit and tenant lifecycle calls after the transaction commits.
- `npm run build` builds all three workspaces. The Azure package includes only the API and dashboard. Deploy `frontend/tenant/dist` separately with the tenant API URL configured at build time.

---

## Production deployment

```bash
npm run build:prod   # API + dashboard → stayid-backend/public/web
NODE_ENV=production npm run start:prod
```

High-level checklist:

1. Set `NODE_ENV=production` and strong secrets (see [`docs/PRODUCTION.md`](docs/PRODUCTION.md)).
2. Restrict `CORS_ORIGIN` to your production front-end origins.
3. Build with `npm run build:prod` (sets `VITE_API_URL` in `.env` before building).
4. Apply the Prisma schema and [stay integrity indexes](docs/STAY_INTEGRITY.md) before enabling writes.
5. Run seed **once** for admin bootstrap, then rotate passwords.
6. Start API: `npm run start:prod` (entry: `stayid-backend/dist/main.js`).
7. Optionally `SERVE_WEB=true` to serve dashboard from API; otherwise use CDN/nginx for `frontend/dashboard/dist`.
8. Disable or protect `/api/docs` in production.

Full checklist: [`docs/PRODUCTION.md`](docs/PRODUCTION.md)

---

## Documentation

| Document | Contents |
| --- | --- |
| [`docs/NEXT_STEPS.md`](docs/NEXT_STEPS.md) | Step-by-step local setup checklist |
| [`docs/DEV_CREDENTIALS.md`](docs/DEV_CREDENTIALS.md) | Local admin/owner login (from `.env`) |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System design and schemas |
| [`docs/FRONTEND_ARCHITECTURE.md`](docs/FRONTEND_ARCHITECTURE.md) | Routes, features, API mapping |
| [`docs/PRODUCT_ARCHITECTURE.md`](docs/PRODUCT_ARCHITECTURE.md) | Product vision and roadmap |
| [`docs/PRODUCTION.md`](docs/PRODUCTION.md) | Deploy and security checklist |
| [`docs/SECURITY_BACKLOG.md`](docs/SECURITY_BACKLOG.md) | Open security follow-ups |
| [`docs/RAZORPAY_SETUP.md`](docs/RAZORPAY_SETUP.md) | Owner signup payments |
| [`docs/GOOGLE_SHEETS_SETUP.md`](docs/GOOGLE_SHEETS_SETUP.md) | Signup/sales sheet sync |
| [`docs/DATABASE.md`](docs/DATABASE.md) | Database overview |
| [`stayid-backend/README.md`](stayid-backend/README.md) | Backend-focused quick reference |

---

## Security

- Passwords hashed with **bcrypt** (cost 12) for provisioned accounts.
- **JWT** access tokens + refresh tokens; guards enforce roles and permissions.
- Owner queries scoped by authenticated `ownerId`.
- **Helmet**, validation pipe, and throttling on the API.
- Aadhaar stored as HMAC hash for lookup; optional encryption at rest.
- Never commit `.env`, credentials, or `uploads/` with real PII.

Report security issues privately to the maintainers (do not open public issues with exploit details).

---

## Troubleshooting

| Problem | What to do |
| --- | --- |
| `ERR_CONNECTION_REFUSED` on port 3000 | API not running → `npm run dev`; read `[api]` logs |
| `P1000` / database auth failed | Run `npm run db:init` → `npm run setup` → `npm run dev` |
| Login fails but API is up | Check [`docs/DEV_CREDENTIALS.md`](docs/DEV_CREDENTIALS.md); re-run `npm run setup` after changing `SEED_*` |
| Signup: "Could not start signup" | See API error in UI; often duplicate email — refresh and continue to payment |
| Signup: no login after step 1 | Expected — account is created **after** payment (step 2) |
| Razorpay checkout won't open | Set keys in `.env` or use `SIGNUP_PAYMENT_MODE=mock` |
| `prisma generate` fails on Windows | Stop the API process (DLL lock), then `npm run setup` |
| CORS errors | Add your dashboard origin to `CORS_ORIGIN` in `.env` |

---

## License

Private / all rights reserved unless a `LICENSE` file is added to this repository.

---

<p align="center">
  <strong>nexStayIn</strong> — one identity, every stay.
</p>
