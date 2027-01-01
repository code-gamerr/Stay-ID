# Production checklist

nexStayIn is **not** public until this list is done. Local `.env` stays on `NODE_ENV=development` for day-to-day work. Production uses `.env.production` / Azure App Settings.

## 1. Generate production secrets

```bash
npm run prod:secrets
```

Creates a gitignored production template. Keep existing encryption keys when updating a configured installation. Do not regenerate keys on a populated database.

Then fill:

- Real `DATABASE_URL` (Azure Postgres + `sslmode=require`)
- Real `APP_PUBLIC_URL` / `CORS_ORIGIN` (HTTPS)
- Razorpay **live** keys (`rzp_live_*`) when taking real payments

Validate:

```bash
npm run prod:check
```

Supply runtime credentials through Azure App Settings. The root `npm run start:prod` command loads only the production file and process environment, giving exported values precedence and forcing production validation. Keep `SEED_DEMO_ACCOUNTS=false`. For a new admin only, pass `SEED_ADMIN_EMAIL` and a unique `SEED_ADMIN_PASSWORD` of at least 20 characters to the production seed process. Run the seed with `NODE_ENV=production`. Existing accounts are left unchanged. Remove the one-time credentials afterward. If an installation used shared credentials, reset the actual account password and revoke old sessions.

## 2. Environment rules (enforced at API boot)

| Variable | Requirement |
| --- | --- |
| `NODE_ENV` | `production` |
| `JWT_SECRET` | Unique random ≥32 chars (not `dev-jwt` / `change-me`) |
| `AADHAAR_HASH_SECRET` | ≥32 unique chars |
| `AADHAAR_ENCRYPTION_KEY_BASE64` | `openssl rand -base64 32` (not all `A`s) |
| `CORS_ORIGIN` | HTTPS origins only (no localhost) |
| `APP_PUBLIC_URL` | Public HTTPS dashboard URL |
| `DATABASE_URL` | Managed Postgres (not localhost) |
| `SIGNUP_CREDENTIAL_SECRET` | ≥32 random chars |
| `SIGNUP_PAYMENT_MODE` | `razorpay` (not `mock`) |
| `RAZORPAY_KEY_ID` / `SECRET` | Live ID and dedicated live secret required |
| `TENANT_OTP_DEV_CODE` | **Must be unset** |
| `VITE_API_URL` | Set at **build time** (often `/api/v1` with `SERVE_WEB=true`) |

Optional:

- `COOKIE_SAME_SITE=none` — different sites (HTTPS only)
- `SERVE_WEB=true` — dashboard from API `public/web`
- `SWAGGER_ENABLED=false` and `ADMIN_DB_BROWSER_ENABLED=false` are required
- `TENANT_APP_PUBLISHED=true` + `TENANT_APP_URL` — only when tenant web is deployed

Boot validates via `validateProductionSecurityConfig`.

## 3. Build & package

```bash
# Artifacts for single-host / SERVE_WEB
npm run build:prod

# Azure zip (API + dashboard)
npm run package:azure
```

## 4. Deploy (Azure)

See [`azure/README.md`](../azure/README.md) and [`DEPLOY_PUBLISH.md`](../DEPLOY_PUBLISH.md).

1. New resource group / App Service / Postgres (not MedMX)
2. Paste settings from `.env.production` into App Service Configuration
3. Deploy `deploy/stayid-azure.zip`
4. Startup: `node dist/main.js`
5. Apply the Prisma schema and [stay integrity indexes](STAY_INTEGRITY.md). Seed once on a new database.
6. Verify `/api/v1/health` and `/login`
7. **Rotate** bootstrap admin/owner passwords

## 5. Security posture

- JWT + permission guards on non-public routes
- Owner data scoped by `ownerId`
- Uploads via signed URLs only
- Refresh token HttpOnly cookie; access token in memory
- Auth rate-limited; OTP never returned / bypassed in production
- Admin DB browser off unless `ADMIN_DB_BROWSER_ENABLED=true`
- Generic 500 messages in production

## 6. Operations

- Health: `GET /api/v1/health`
- Keep `/api/docs` disabled
- Monitor Postgres and API 5xx

## End-to-end flows

| Actor | Flow |
| --- | --- |
| **Admin** | Login → PG owners → create account → share credentials |
| **Owner** | Login → properties → register tenant → check-in → checkout |
| **Platform** | Fraud reports, dashboard metrics, identity search |
