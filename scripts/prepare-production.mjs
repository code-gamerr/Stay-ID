/**
 * Build API + dashboard and optionally copy dashboard into API public/web for SERVE_WEB=true.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dashboardDist = resolve(root, 'frontend/dashboard/dist');
const webRoot = resolve(root, 'stayid-backend/public/web');

function run(cmd, args, cwd = root) {
  const r = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

console.log('Building backend…');
run('npm', ['run', 'build', '--workspace', '@stayid/backend']);

console.log('Building dashboard…');
run('npm', ['run', 'build', '--workspace', 'frontend/dashboard']);

if (!existsSync(resolve(dashboardDist, 'index.html'))) {
  console.error('Dashboard build missing frontend/dashboard/dist/index.html');
  process.exit(1);
}

rmSync(webRoot, { recursive: true, force: true });
mkdirSync(webRoot, { recursive: true });
cpSync(dashboardDist, webRoot, { recursive: true });

console.log('\n✓ Production artifacts ready.');
console.log('  API entry: stayid-backend/dist/main.js');
console.log('  Dashboard: stayid-backend/public/web (set SERVE_WEB=true to serve from API)');
console.log('\nStart API: npm run start:prod');
