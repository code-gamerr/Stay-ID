/**
 * Load key=value pairs from the repo root `.env` (comments and blank lines skipped).
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function rootEnvPath() {
  return resolve(root, '.env');
}

export function rootEnvTemplatePath() {
  return resolve(root, 'scripts', 'env.template');
}

export function loadRootEnv(filePath = rootEnvPath()) {
  if (!existsSync(filePath)) return {};
  const result = {};
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf('=');
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1);
    result[key] = value;
  }
  return result;
}

export function mergeEnvIntoProcess(extraPath = rootEnvPath()) {
  Object.assign(process.env, loadRootEnv(extraPath));
}
