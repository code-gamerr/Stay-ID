/**
 * Build nexStayIn for Azure App Service (API + owner/admin dashboard only).
 * Excludes: docs/, frontend/tenant/, dev seed data packaging.
 *
 * Output: deploy/azure/  and  deploy/stayid-azure.zip
 */
import { spawnSync } from 'node:child_process';
// spawnSync imported above — also used for tar zip (forward-slash paths for Linux)
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backend = resolve(root, 'stayid-backend');
const deployDir = resolve(root, 'deploy', 'azure');
const zipPath = resolve(root, 'deploy', 'stayid-azure.zip');

function run(cmd, args, cwd = root, env = process.env) {
  const r = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env,
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

console.log('═══ nexStayIn Azure package (dashboard + API, no tenant app) ═══\n');

const buildEnv = {
  ...process.env,
  VITE_API_URL: process.env.VITE_API_URL ?? '/api/v1',
  VITE_TENANT_APP_PUBLISHED: 'false',
};

console.log('1/4 Building API + dashboard…');
run('npm', ['run', 'build', '--workspace', '@stayid/backend'], root);
run('npm', ['run', 'build', '--workspace', 'frontend/dashboard'], root, buildEnv);

const dashboardDist = resolve(root, 'frontend/dashboard/dist');
const webRoot = resolve(backend, 'public/web');
if (!existsSync(resolve(dashboardDist, 'index.html'))) {
  console.error('Missing frontend/dashboard/dist/index.html');
  process.exit(1);
}

rmSync(webRoot, { recursive: true, force: true });
mkdirSync(webRoot, { recursive: true });
cpSync(dashboardDist, webRoot, { recursive: true });

console.log('2/4 Assembling deploy/azure/…');
rmSync(deployDir, { recursive: true, force: true });
mkdirSync(deployDir, { recursive: true });

cpSync(resolve(backend, 'dist'), resolve(deployDir, 'dist'), { recursive: true });
cpSync(resolve(backend, 'public'), resolve(deployDir, 'public'), { recursive: true });
cpSync(resolve(backend, 'prisma'), resolve(deployDir, 'prisma'), { recursive: true });

const backendPkg = JSON.parse(readFileSync(resolve(backend, 'package.json'), 'utf8'));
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

if (existsSync(resolve(root, 'azure', 'startup.sh'))) {
  cpSync(resolve(root, 'azure', 'startup.sh'), resolve(deployDir, 'startup.sh'));
}

console.log('3/4 Installing production dependencies in deploy/azure/…');
run('npm', ['install', '--omit=dev'], deployDir);

console.log('4/4 Creating zip archive…');
mkdirSync(resolve(root, 'deploy'), { recursive: true });
rmSync(zipPath, { force: true });
const tar = spawnSync('tar', ['-a', '-c', '-f', zipPath, '-C', deployDir, '.'], {
  cwd: root,
  stdio: 'inherit',
});
if (tar.status !== 0) process.exit(tar.status ?? 1);

console.log('\n✓ Azure package ready');
console.log('  Folder: deploy/azure/');
console.log('  Zip:    deploy/stayid-azure.zip');
console.log('\nNext: see DEPLOY_PUBLISH.md and azure/README.md');
