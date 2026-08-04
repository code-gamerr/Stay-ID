import { Logger } from '@nestjs/common';

const DEFAULT_JWT = 'change-me-use-openssl-rand-hex-32-in-production';
const WEAK_JWT_MARKERS = ['dev-jwt', 'change-me', 'change-in-production'];
const WEAK_SIGNUP_SECRET_MARKERS = ['change-me', 'dev-mock'];

function isLocalhostUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '0.0.0.0';
  } catch {
    return /localhost|127\.0\.0\.1/.test(value);
  }
}

function looksLikePlaceholderKey(value: string): boolean {
  const v = value.toLowerCase();
  return (
    !v ||
    v.includes('your_key') ||
    v.includes('your-') ||
    v.includes('replace') ||
    v.includes('xxxx')
  );
}

export function validateProductionSecurityConfig() {
  if (process.env.NODE_ENV !== 'production') return;

  const logger = new Logger('SecurityBootstrap');
  const errors: string[] = [];

  const jwt = process.env.JWT_SECRET ?? '';
  if (!jwt || jwt.length < 32 || jwt === DEFAULT_JWT || WEAK_JWT_MARKERS.some((m) => jwt.includes(m))) {
    errors.push('JWT_SECRET must be a unique random string of at least 32 characters');
  }

  const aadhaarHash = process.env.AADHAAR_HASH_SECRET ?? '';
  if (!aadhaarHash || aadhaarHash.length < 32 || WEAK_JWT_MARKERS.some((m) => aadhaarHash.includes(m))) {
    errors.push('AADHAAR_HASH_SECRET must be at least 32 unique characters');
  }

  const aadhaarKey = process.env.AADHAAR_ENCRYPTION_KEY_BASE64 ?? '';
  if (!aadhaarKey || aadhaarKey.length < 32 || /^A+=$/.test(aadhaarKey)) {
    errors.push('AADHAAR_ENCRYPTION_KEY_BASE64 must be a real 32-byte key (openssl rand -base64 32)');
  }

  const cors = process.env.CORS_ORIGIN?.trim() ?? '';
  if (!cors) {
    errors.push('CORS_ORIGIN must list your production dashboard origin (HTTPS)');
  } else {
    const origins = cors.split(',').map((s) => s.trim()).filter(Boolean);
    for (const origin of origins) {
      if (isLocalhostUrl(origin)) {
        errors.push(`CORS_ORIGIN must not include localhost in production (${origin})`);
      } else if (!origin.startsWith('https://')) {
        errors.push(`CORS_ORIGIN entries must use HTTPS in production (${origin})`);
      }
    }
  }

  if (process.env.TENANT_OTP_DEV_CODE?.trim()) {
    errors.push('TENANT_OTP_DEV_CODE must not be set in production');
  }

  if (process.env.TENANT_APP_PUBLISHED === 'true' && !process.env.TENANT_APP_URL?.trim()) {
    errors.push('TENANT_APP_URL is required when TENANT_APP_PUBLISHED=true');
  }

  if (process.env.TENANT_APP_PUBLISHED === 'true') {
    const tenantUrl = process.env.TENANT_APP_URL?.trim() ?? '';
    if (tenantUrl && isLocalhostUrl(tenantUrl)) {
      errors.push('TENANT_APP_URL must be a public HTTPS URL in production (not localhost)');
    }
    if (tenantUrl && !tenantUrl.startsWith('https://')) {
      errors.push('TENANT_APP_URL must use HTTPS in production');
    }
  }

  const appPublic = process.env.APP_PUBLIC_URL?.trim() ?? '';
  if (!appPublic) {
    errors.push('APP_PUBLIC_URL must be your public dashboard URL (https://...)');
  } else if (isLocalhostUrl(appPublic)) {
    errors.push('APP_PUBLIC_URL must not be localhost in production');
  } else if (!appPublic.startsWith('https://')) {
    errors.push('APP_PUBLIC_URL must use HTTPS in production');
  }

  const signupSecret = process.env.SIGNUP_CREDENTIAL_SECRET ?? '';
  if (
    !signupSecret ||
    signupSecret.length < 32 ||
    WEAK_SIGNUP_SECRET_MARKERS.some((m) => signupSecret.toLowerCase().includes(m))
  ) {
    errors.push('SIGNUP_CREDENTIAL_SECRET must be at least 32 random characters');
  }

  const paymentMode = process.env.SIGNUP_PAYMENT_MODE?.toLowerCase() ?? 'razorpay';
  if (paymentMode === 'mock') {
    errors.push('SIGNUP_PAYMENT_MODE=mock is not allowed in production');
  }
  if (paymentMode === 'razorpay') {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? '';
    if (!keyId || looksLikePlaceholderKey(keyId)) {
      errors.push('RAZORPAY_KEY_ID is required when SIGNUP_PAYMENT_MODE=razorpay');
    }
    if (!keySecret || looksLikePlaceholderKey(keySecret)) {
      errors.push('RAZORPAY_KEY_SECRET is required when SIGNUP_PAYMENT_MODE=razorpay');
    }
    if (keyId.startsWith('rzp_test_')) {
      logger.warn(
        'RAZORPAY_KEY_ID is a TEST key (rzp_test_*). Use live keys (rzp_live_*) for real payments.',
      );
    }
  }

  const databaseUrl = process.env.DATABASE_URL?.trim() ?? '';
  if (!databaseUrl) {
    errors.push('DATABASE_URL is required in production');
  } else if (isLocalhostUrl(databaseUrl) || databaseUrl.includes('@localhost:') || databaseUrl.includes('@127.0.0.1:')) {
    errors.push('DATABASE_URL must point at managed production Postgres (not localhost)');
  }

  if (process.env.SWAGGER_ENABLED === 'true') {
    logger.warn('SWAGGER_ENABLED=true — protect /api/docs in production');
  }

  if (process.env.ADMIN_DB_BROWSER_ENABLED === 'true') {
    logger.warn('ADMIN_DB_BROWSER_ENABLED=true — admin DB browser is active in production');
  }

  if (process.env.SEED_DEMO_ACCOUNTS === 'true') {
    logger.warn(
      'SEED_DEMO_ACCOUNTS=true — rotate SEED_ADMIN_PASSWORD / SEED_OWNER_PASSWORD immediately after first seed',
    );
  }

  if (errors.length) {
    throw new Error(`Production security configuration invalid:\n- ${errors.join('\n- ')}`);
  }

  logger.log('Production security configuration validated');
}
