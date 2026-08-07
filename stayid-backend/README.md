# nexStayIn API (`stayid-backend`)

NestJS modular monolith — Prisma + PostgreSQL. Part of the [nexStayIn monorepo](../README.md).

## Quick start

From the **repo root**:

```bash
npm install
npm run env:setup   # creates root .env from template
npm run db:init     # Windows: bootstrap Postgres (see root README)
npm run setup       # prisma generate + db push + seed
npm run dev         # API + dashboard
```

- API: http://localhost:3000/api/v1  
- Swagger: http://localhost:3000/api/docs  

Dev logins: [`docs/DEV_CREDENTIALS.md`](../docs/DEV_CREDENTIALS.md)

## Commands (this workspace)

```bash
npm run start:dev      # watch mode (or npm run dev:api from root)
npm run prisma:studio  # DB GUI
npm run prisma:push    # sync schema
npm run db:seed        # roles + seed users
npm run test           # Jest
```

## Modules

`src/modules/` — `auth`, `identity`, `property`, `stay`, `signup`, `admin`, `dashboard`, `threat`, `billing`, `operations`, `automation`, `communication`, `audit`

Database docs: [`docs/DATABASE.md`](../docs/DATABASE.md) · Architecture: [`docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md)
