/**
 * Prisma generates into node_modules/.prisma/client, but @prisma/client types
 * resolve via @prisma/client/node_modules/.prisma/client. Create that junction
 * on Windows (symlink on Unix) so TypeScript and the IDE see the same client.
 */
import { existsSync, lstatSync, mkdirSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const generated = join(repoRoot, 'node_modules', '.prisma', 'client');
const linkParent = join(repoRoot, 'node_modules', '@prisma', 'client', 'node_modules', '.prisma');
const linkPath = join(linkParent, 'client');

if (!existsSync(generated)) {
  console.warn('[link-prisma-client] Skip: run prisma generate first.');
  process.exit(0);
}

mkdirSync(linkParent, { recursive: true });

if (existsSync(linkPath)) {
  const stat = lstatSync(linkPath);
  if (stat.isSymbolicLink() || stat.isDirectory()) {
    process.exit(0);
  }
}

const target = generated;
const type = process.platform === 'win32' ? 'junction' : 'dir';
symlinkSync(target, linkPath, type);
console.log('[link-prisma-client] Linked @prisma/client -> .prisma/client');
