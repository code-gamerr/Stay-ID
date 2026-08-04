import path from 'node:path';
import { defineConfig } from 'prisma/config';
import { loadRootEnv, rootEnvPath } from '../scripts/load-root-env.mjs';

// Repo `.env` lives at monorepo root; load it for Prisma CLI (db push, migrate, etc.).
for (const [key, value] of Object.entries(loadRootEnv(rootEnvPath()))) {
  if (process.env[key] === undefined || process.env[key] === '') {
    process.env[key] = value;
  }
}

export default defineConfig({
  schema: path.join('prisma', 'schema.prisma'),
  migrations: { path: path.join('prisma', 'migrations') },
});
