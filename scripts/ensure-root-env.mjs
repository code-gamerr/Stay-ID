/**
 * Ensure repo root `.env` exists: copy from `scripts/env.template` if missing,
 * or add any keys from the template that are not yet in `.env`.
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { loadRootEnv, rootEnvPath, rootEnvTemplatePath } from './load-root-env.mjs';

function parseEnvLines(content) {
  return content.split(/\r?\n/);
}

function upsertKey(lines, key, value) {
  const prefix = `${key}=`;
  const idx = lines.findIndex((line) => line.trim().startsWith(prefix));
  const next = `${key}=${value}`;
  if (idx >= 0) {
    lines[idx] = next;
  } else {
    lines.push(next);
  }
}

const envPath = rootEnvPath();
const templatePath = rootEnvTemplatePath();

if (!existsSync(templatePath)) {
  console.error('Missing scripts/env.template');
  process.exit(1);
}

if (!existsSync(envPath)) {
  copyFileSync(templatePath, envPath);
  console.log('Created .env from scripts/env.template');
  process.exit(0);
}

const existing = loadRootEnv(envPath);
const template = loadRootEnv(templatePath);
const lines = parseEnvLines(readFileSync(envPath, 'utf8'));
let added = 0;

for (const [key, value] of Object.entries(template)) {
  if (!(key in existing)) {
    upsertKey(lines, key, value);
    added += 1;
  }
}

if (added > 0) {
  writeFileSync(envPath, `${lines.join('\n').replace(/\n*$/, '')}\n`, 'utf8');
  console.log(`Added ${added} missing key(s) to .env from scripts/env.template`);
} else {
  console.log('.env is up to date');
}
