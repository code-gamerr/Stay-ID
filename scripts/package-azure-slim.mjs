/**
 * Slim Azure package (no node_modules) — Azure runs npm install on deploy.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backend = resolve(root, 'stayid-backend');
const deployDir = resolve(root, 'deploy', 'azure-slim');
const zipPath = resolve(root, 'deploy', 'stayid-azure-slim.zip');

function run(cmd, args, cwd = root, env = process.env) {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32', env });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const buildEnv = {
  ...process.env,
  VITE_API_URL: process.env.VITE_API_URL ?? '/api/v1',
  VITE_TENANT_APP_PUBLISHED: 'false',
};

console.log('Building API + dashboard…');
run('npm', ['run', 'build', '--workspace', '@stayid/backend'], root);
run('npm', ['run', 'build', '--workspace', 'frontend/dashboard'], root, buildEnv);

const dashboardDist = resolve(root, 'frontend/dashboard/dist');
const webRoot = resolve(backend, 'public/web');
rmSync(webRoot, { recursive: true, force: true });
mkdirSync(webRoot, { recursive: true });
cpSync(dashboardDist, webRoot, { recursive: true });

rmSync(deployDir, { recursive: true, force: true });
mkdirSync(deployDir, { recursive: true });
cpSync(resolve(backend, 'dist'), resolve(deployDir, 'dist'), { recursive: true });
cpSync(resolve(backend, 'public'), resolve(deployDir, 'public'), { recursive: true });
cpSync(resolve(backend, 'prisma'), resolve(deployDir, 'prisma'), { recursive: true });

const backendPkg = JSON.parse(readFileSync(resolve(backend, 'package.json'), 'utf8'));
if (existsSync(resolve(root, 'azure', 'startup.sh'))) {
  cpSync(resolve(root, 'azure', 'startup.sh'), resolve(deployDir, 'startup.sh'));
}

writeFileSync(
  resolve(deployDir, 'package.json'),
  JSON.stringify(
    {
      name: '@stayid/api-azure',
      version: backendPkg.version ?? '1.0.0',
      private: true,
      scripts: {
        start: 'node dist/main.js',
        postinstall: 'npx prisma generate',
      },
      engines: { node: '>=20' },
      overrides: JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).overrides,
      dependencies: {
        ...(backendPkg.dependencies ?? {}),
        prisma: backendPkg.devDependencies?.prisma ?? '^6.19.0',
      },
    },
    null,
    2,
  ),
);

mkdirSync(resolve(root, 'deploy'), { recursive: true });
rmSync(zipPath, { force: true });
// tar creates forward-slash paths — required for Linux App Service zipdeploy
const tar = spawnSync('tar', ['-a', '-c', '-f', zipPath, '-C', deployDir, '.'], {
  cwd: root,
  stdio: 'inherit',
});
if (tar.status !== 0) process.exit(tar.status ?? 1);

console.log(`\n✓ Slim package: ${zipPath}`);
