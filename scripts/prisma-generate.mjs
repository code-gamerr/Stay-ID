import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backend = resolve(root, 'stayid-backend');

const gen = spawnSync('npx', ['prisma', 'generate'], {
  cwd: backend,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (gen.status !== 0) {
  console.warn(
    '[prisma-generate] prisma generate failed (stop `npm run dev` if query_engine DLL is locked). Linking existing client for IDE types…',
  );
}

const link = spawnSync('node', ['scripts/link-prisma-client.mjs'], {
  cwd: root,
  stdio: 'inherit',
});

process.exit(link.status ?? (gen.status === 0 ? 0 : 1));
