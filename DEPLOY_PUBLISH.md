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
| **Bootstrap admin** | Optional one-time seed process with unique credentials |

Single App Service serves API + dashboard when `SERVE_WEB=true`.

## NOT published

| Excluded | Reason |
|----------|--------|
| **`docs/` folder** | Internal documentation only — not in deploy zip |
| **`frontend/tenant/`** | Tenant app under development — not built or deployed |
| **Other dev-only accounts** | Demo owner seeding is disabled in production |
| **`TENANT_OTP_DEV_CODE`** | Blocked in production boot validation |
| **Tenant app invites** | Hidden in UI; API returns error until `TENANT_APP_PUBLISHED=true` |
| **Swagger `/api/docs`** | Disabled in production |
| **Admin DB browser** | Disabled in production |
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
4. [ ] Run `npm run prod:check` and resolve any configuration errors.
5. [ ] Run `npm run package:azure`
6. [ ] Set Azure app settings from `azure/app-settings.template.env`
7. [ ] Deploy the zip, apply the schema and [stay integrity indexes](docs/STAY_INTEGRITY.md), then seed a new database once.
8. [ ] Verify `/api/v1/health` and `/login`
9. [ ] Verify admin access at `/console/access` and remove any one-time credentials. See [production setup](docs/PRODUCTION.md).

## Commands

```bash
npm run db:purge-dev     # Remove dev seed owner/admin from database
npm run package:azure    # Build + zip for Azure
```

See `azure/README.md` for full Azure steps.
