# nexStayIn on Azure App Service

Deploy to a **new** App Service — do not reuse MedMX Labs resources.

## Prerequisites

- Azure CLI (`az login`)
- New resource group, e.g. `stayid-prod-rg`
- New App Service Plan (Linux, Node 20)
- New App Service, e.g. `stayid-api-prod`
- New Azure Database for PostgreSQL — database name `stayid`

## 1. Package locally

```bash
npm run db:purge-dev          # remove local seed test data (optional)
npm run package:azure         # creates deploy/stayid-azure.zip
```

## 2. Create App Service (example)

```bash
az group create -n stayid-prod-rg -l centralindia
az appservice plan create -g stayid-prod-rg -n stayid-plan --is-linux --sku B1
az webapp create -g stayid-prod-rg -p stayid-plan -n stayid-api-prod --runtime "NODE:20-lts"
```

## 3. Configure app settings

Copy `azure/app-settings.template.env` into the Azure Portal → App Service → **Configuration**.

Set `DATABASE_URL`, secrets, and `APP_PUBLIC_URL` to your nexStayIn hostname.

## 4. Deploy zip

```bash
az webapp deployment source config-zip \
  -g stayid-prod-rg \
  -n stayid-api-prod \
  --src deploy/stayid-azure.zip
```

Set startup command (Configuration → General settings):

```
node dist/main.js
```

## 5. Database

From your machine (with production `DATABASE_URL`):

```bash
node scripts/with-root-env.mjs --cwd stayid-backend -- npx prisma db push
node scripts/with-root-env.mjs --cwd stayid-backend -- npx ts-node --transpile-only prisma/seed.ts
```

`SEED_DEMO_ACCOUNTS` should be **`false`** on long-lived Azure hosts. Only set `true` once to bootstrap, then rotate passwords, disable demo flags, and remove seed secrets from App Settings. See [`docs/SECURITY_BACKLOG.md`](../docs/SECURITY_BACKLOG.md).

## 6. Hardening (production)

```bash
# Force HTTP → HTTPS (App Service)
az webapp update -g stayid-prod-rg -n stayid-platform-api --https-only true

# Prefer TLS 1.2+
az webapp config set -g stayid-prod-rg -n stayid-platform-api --min-tls-version "1.2"
```

**Payments:** `GET /api/v1/public/signup/config` exposes `razorpay_key_id`. On any production hostname, use **`rzp_live_*`** (and matching secret) — never leave `rzp_test_*` indefinitely. Test keys on Azure `*.azurewebsites.net` confuse checkout integrity and look like a live/misconfig bug in audits.

Set via App Settings (or Key Vault references):

| Setting | Prod expectation |
|---|---|
| `SIGNUP_PAYMENT_MODE` | `razorpay` |
| `RAZORPAY_KEY_ID` | `rzp_live_…` |
| `RAZORPAY_KEY_SECRET` | live secret (never in git) |
| `NODE_ENV` | `production` |

**Also recommended:** restrict SCM/Kudu publish credentials; put Front Door / WAF in front; rotate publish profile after team changes.

## 7. Verify

- `http://your-app.azurewebsites.net/…` → redirects to HTTPS (HTTPS Only on)
- `GET https://your-app.azurewebsites.net/api/v1/health` → 200
- `https://your-app.azurewebsites.net/login` → owner sign-in form
- `https://your-app.azurewebsites.net/console/access` → admin login
- Signup config shows `rzp_live_*` once live keys are wired (not `rzp_test_*`)

MedMX Labs is unaffected — separate resource group, App Service, and database.
