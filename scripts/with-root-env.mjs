/**
 * Run a command with repo root `.env` merged into the child process environment.
 * Usage: node scripts/with-root-env.mjs --cwd stayid-backend -- npx prisma db push
 */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRootEnv, rootEnvPath } from './load-root-env.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);

let cwd = root;
let cmdArgs = argv;

const cwdIdx = argv.indexOf('--cwd');
if (cwdIdx !== -1) {
  cwd = resolve(root, argv[cwdIdx + 1]);
  cmdArgs = argv.filter((_, i) => i !== cwdIdx && i !== cwdIdx + 1);
}

const sep = cmdArgs.indexOf('--');
if (sep === -1) {
  console.error('Usage: node scripts/with-root-env.mjs [--cwd dir] -- <command> [args...]');
  process.exit(1);
}

const [cmd, ...args] = cmdArgs.slice(sep + 1);
if (!cmd) {
  console.error('Missing command after --');
  process.exit(1);
}

const envFile = rootEnvPath();
const explicitProduction = cmdArgs.slice(0, sep).includes('--production');
const production = explicitProduction || process.env.NODE_ENV === 'production';
const fileEnv = production
  ? (explicitProduction ? loadRootEnv(resolve(root, '.env.production')) : {})
  : loadRootEnv(envFile);
if (!production && !Object.keys(fileEnv).length) {
  console.warn(`[with-root-env] No ${envFile} found — using process env only`);
}

const r = spawnSync(cmd, args, {
  cwd,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...fileEnv, ...process.env, ...(production && { NODE_ENV: 'production' }) },
});

process.exit(r.status ?? 1);
