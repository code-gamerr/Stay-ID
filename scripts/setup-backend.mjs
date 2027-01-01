/**
 * One-command local setup (no Docker):
 * - ensure root .env from scripts/env.template
 * - npm install (from repo root)
 * - prisma generate + db push + seed (using root .env)
 */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRootEnv } from './load-root-env.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backend = resolve(root, 'stayid-backend');

function run(cmd, args, cwd = root) {
  const r = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, ...loadRootEnv() },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

run('node', ['scripts/ensure-root-env.mjs'], root);
run('npm', ['install'], root);
run('npx', ['prisma', 'generate'], backend);
run('node', ['scripts/link-prisma-client.mjs'], root);
run('node', ['scripts/with-root-env.mjs', '--cwd', 'stayid-backend', '--', 'npx', 'prisma', 'db', 'push', '--accept-data-loss'], root);
run('node', ['scripts/with-root-env.mjs', '--cwd', 'stayid-backend', '--', 'npx', 'prisma', 'db', 'execute', '--schema', 'prisma/schema.prisma', '--file', 'prisma/sql/001_stay_integrity.sql'], root);
run('node', ['scripts/with-root-env.mjs', '--cwd', 'stayid-backend', '--', 'npx', 'ts-node', '--transpile-only', 'prisma/seed.ts'], root);
console.log('\n✓ nexStayIn backend ready. Run: npm run dev');
