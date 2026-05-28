# Production checklist

## Environment

- Set `NODE_ENV=production`
- Generate strong `JWT_SECRET` (32+ random bytes)
- Set `AADHAAR_HASH_SECRET` and `AADHAAR_ENCRYPTION_KEY_BASE64` from a secrets manager
- Restrict `CORS_ORIGIN` to your dashboard origin only
- Use managed PostgreSQL with TLS
- Override `SEED_*` passwords or disable re-seeding on deploy

## Deploy

1. `npm run build` at repo root (API + dashboard)
2. Run `npx prisma db push` (or migrations) against production DB
3. Run seed **once** for admin bootstrap, then rotate admin password
4. Serve API behind HTTPS reverse proxy (port 3000 internal)
5. Serve dashboard static files from `frontend/dashboard/dist` via CDN or nginx

## Security

- JWT + permission guards on every non-public route
- Owner data scoped by `ownerId` from authenticated session
- Admin routes require `admin:owners` permission
- Passwords hashed with bcrypt (cost 12) for provisioned accounts
- Helmet + validation pipe enabled globally

## Operations

- Health: `GET /api/v1/health`
- Swagger: disable or protect `/api/docs` in production
- Monitor PostgreSQL connections and API 5xx rates
- Audit trail: `audit.audit_logs` for owner provisioning events

## End-to-end flows

| Actor | Flow |
| --- | --- |
| **Admin** | Login → PG owners → create account → share credentials |
| **Owner** | Login → properties → register tenant → check-in → checkout |
| **Platform** | Fraud reports, dashboard metrics, identity search |
