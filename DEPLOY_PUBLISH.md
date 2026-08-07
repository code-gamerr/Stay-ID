# What gets published to Azure

Read this before deploying. **MedMX Labs is not touched.**

## Published (live on Azure)

| Component | Description |
|-----------|-------------|
| **nexStayIn API** | NestJS backend (`stayid-backend/dist`) — auth, owners, properties, stays, billing, admin |
| **Owner dashboard** | Marketing site, owner signup, owner console (`/owner/*`) |
| **Admin console** | Platform admin at `/console/access` and `/admin/*` |
| **PostgreSQL schema** | All tables via Prisma — fresh `stayid` database on Azure |
| **Platform seed** | Roles, permissions, subscription plans, amenity catalog, complaint categories |
| **Bootstrap admin** | `admin.dev@stayid-temp.local` (from Azure `SEED_ADMIN_*` settings) |
| **Bootstrap owner** | `owner.dev@stayid-temp.local` + demo property (from Azure `SEED_OWNER_*`, `SEED_DEMO_ACCOUNTS=true`) |

Single App Service serves API + dashboard when `SERVE_WEB=true`.

## NOT published

| Excluded | Reason |
|----------|--------|
| **`docs/` folder** | Internal documentation only — not in deploy zip |
| **`frontend/tenant/`** | Tenant app under development — not built or deployed |
| **Other dev-only accounts** | Only the two bootstrap logins above are seeded — no extra test data |
| **`TENANT_OTP_DEV_CODE`** | Blocked in production boot validation |
| **Tenant app invites** | Hidden in UI; API returns error until `TENANT_APP_PUBLISHED=true` |
| **Swagger `/api/docs`** | Disabled unless `SWAGGER_ENABLED=true` |
| **Admin DB browser** | Disabled unless `ADMIN_DB_BROWSER_ENABLED=true` |
| **Local `.env`** | Secrets configured in Azure App Service settings only |
| **MedMX Labs** | Separate App Service / database — zero shared resources |

## API routes still on server (not exposed to users)

Tenant REST endpoints exist in the API for future use but **no tenant frontend** is deployed. Owners cannot send tenant app invites until you set `TENANT_APP_PUBLISHED=true`.

## Deploy package contents (`deploy/stayid-azure.zip`)

```
dist/                 # Compiled API
public/web/           # Built dashboard (owner + admin + marketing)
prisma/               # Schema + seed + purge scripts
package.json          # Production dependencies only
node_modules/         # Production npm install
startup.sh            # Azure Linux startup helper
```

**Not in zip:** `docs/`, `frontend/tenant/`, `frontend/dashboard/src/`, tests, dev configs.

## Before first deploy checklist

1. [ ] Create **new** Azure resource group (not MedMX)
2. [ ] Create **new** PostgreSQL database `stayid`
3. [ ] Create **new** App Service `stayid-api-prod`
4. [ ] Run `npm run db:purge-dev` on local DB if cleaning dev data
5. [ ] Run `npm run package:azure`
6. [ ] Set Azure app settings from `azure/app-settings.template.env`
7. [ ] Deploy zip + `prisma db push` + `db:seed` on production DB
8. [ ] Verify `/api/v1/health` and `/login`
9. [ ] Log in: admin at `/console/access`, owner at `/login` (passwords from `docs/DEV_CREDENTIALS.production.local.md` after `npm run prod:secrets`)

## Commands

```bash
npm run db:purge-dev     # Remove dev seed owner/admin from database
npm run package:azure    # Build + zip for Azure
```

See `azure/README.md` for full Azure steps.
