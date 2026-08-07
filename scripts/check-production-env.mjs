/**
 * Validate .env.production (or a path passed as argv[2]) against production rules.
 * Does not start the server.
 *
 * Usage: npm run prod:check
 *        node scripts/check-production-env.mjs .env.production
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(root, process.argv[2] || '.env.production');

function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 0) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return out;
}

function isLocalhostUrl(value) {
  try {
    const u = new URL(value);
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1';
  } catch {
    return /localhost|127\.0\.0\.1/.test(value);
  }
}

if (!existsSync(envPath)) {
  console.error(`Missing ${envPath}`);
  console.error('Run: npm run prod:secrets');
  process.exit(1);
}

const env = parseEnv(readFileSync(envPath, 'utf8'));
const errors = [];
const warnings = [];

if (env.NODE_ENV !== 'production') errors.push('NODE_ENV must be production');

const jwt = env.JWT_SECRET || '';
if (!jwt || jwt.length < 32 || /dev-jwt|change-me/i.test(jwt)) {
  errors.push('JWT_SECRET weak or missing');
}

const aadhaarHash = env.AADHAAR_HASH_SECRET || '';
if (!aadhaarHash || aadhaarHash.length < 32 || /dev-|change-me/i.test(aadhaarHash)) {
  errors.push('AADHAAR_HASH_SECRET weak or missing');
}

const aadhaarKey = env.AADHAAR_ENCRYPTION_KEY_BASE64 || '';
if (!aadhaarKey || aadhaarKey.length < 32 || /^A+=$/.test(aadhaarKey)) {
  errors.push('AADHAAR_ENCRYPTION_KEY_BASE64 invalid');
}

const signupSecret = env.SIGNUP_CREDENTIAL_SECRET || '';
if (!signupSecret || signupSecret.length < 32 || /change-me|dev-mock/i.test(signupSecret)) {
  errors.push('SIGNUP_CREDENTIAL_SECRET weak or missing');
}

if (env.TENANT_OTP_DEV_CODE) errors.push('TENANT_OTP_DEV_CODE must not be set');

const appUrl = env.APP_PUBLIC_URL || '';
if (!appUrl || isLocalhostUrl(appUrl) || !appUrl.startsWith('https://') || appUrl.includes('YOUR-')) {
  errors.push('APP_PUBLIC_URL must be a real https:// URL');
}

const cors = env.CORS_ORIGIN || '';
if (!cors) errors.push('CORS_ORIGIN missing');
else {
  for (const o of cors.split(',').map((s) => s.trim()).filter(Boolean)) {
    if (isLocalhostUrl(o) || !o.startsWith('https://') || o.includes('YOUR-')) {
      errors.push(`CORS_ORIGIN invalid: ${o}`);
    }
  }
}

const db = env.DATABASE_URL || '';
if (!db || isLocalhostUrl(db) || db.includes('@localhost') || db.includes('USER:PASSWORD')) {
  errors.push('DATABASE_URL must be managed Postgres with real credentials');
}

if ((env.SIGNUP_PAYMENT_MODE || 'razorpay') === 'mock') {
  errors.push('SIGNUP_PAYMENT_MODE=mock not allowed');
}
if (!(env.RAZORPAY_KEY_ID || '').trim()) errors.push('RAZORPAY_KEY_ID missing');
if (!(env.RAZORPAY_KEY_SECRET || '').trim()) errors.push('RAZORPAY_KEY_SECRET missing');
if ((env.RAZORPAY_KEY_ID || '').startsWith('rzp_test_')) {
  warnings.push('RAZORPAY_KEY_ID is TEST (rzp_test_*) — use rzp_live_* for real payments');
}

if (env.TENANT_APP_PUBLISHED === 'true') {
  const t = env.TENANT_APP_URL || '';
  if (!t || !t.startsWith('https://') || isLocalhostUrl(t)) {
    errors.push('TENANT_APP_URL required HTTPS when TENANT_APP_PUBLISHED=true');
  }
}

if (env.SEED_DEMO_ACCOUNTS === 'true') {
  warnings.push('SEED_DEMO_ACCOUNTS=true — rotate bootstrap passwords after first seed');
}

console.log(`Checked ${envPath}\n`);
for (const w of warnings) console.warn(`⚠  ${w}`);
if (errors.length) {
  console.error('FAIL — production env is not ready:\n');
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}

console.log('OK — production env passes nexStayIn security checks.');
console.log('Next: npm run package:azure  →  deploy to Azure  →  prisma db push + seed');
