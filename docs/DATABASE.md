# Database

Schema is managed by **Prisma** in `stayid-backend/prisma/schema.prisma`.

```powershell
# From repo root (after npm run setup)
npm run prisma:studio --workspace @stayid/backend
```

Reference docs: [database/](database/) (workflows, ER, relationships).

Use `npm run setup` for `prisma db push` + seed.

Environment variables: single root `.env` (template in `scripts/env.template`).
