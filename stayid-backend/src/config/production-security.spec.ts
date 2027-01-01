import { validateProductionSecurityConfig } from './production-security';

const original = process.env;

beforeEach(() => {
  process.env = {
    NODE_ENV: 'production',
    JWT_SECRET: 'j'.repeat(40),
    AADHAAR_HASH_SECRET: 'h'.repeat(40),
    AADHAAR_ENCRYPTION_KEY_BASE64: Buffer.alloc(32, 1).toString('base64'),
    SIGNUP_CREDENTIAL_SECRET: 's'.repeat(40),
    APP_PUBLIC_URL: 'https://dashboard.example.org',
    CORS_ORIGIN: 'https://dashboard.example.org',
    DATABASE_URL: 'postgresql://db.example.org/stay',
    RAZORPAY_KEY_ID: 'rzp_live_FixtureOnly',
    RAZORPAY_KEY_SECRET: 'fixture-only',
  };
});

afterEach(() => { process.env = original; });

it('accepts isolated runtime settings with no seed credentials', () => {
  expect(validateProductionSecurityConfig).not.toThrow();
});

it.each([
  ['SEED_DEMO_ACCOUNTS', 'true'],
  ['SEED_ADMIN_PASSWORD', 'fixture'],
  ['SEED_OWNER_PASSWORD', 'fixture'],
  ['ADMIN_DB_BROWSER_ENABLED', 'true'],
  ['SWAGGER_ENABLED', 'true'],
  ['RAZORPAY_KEY_ID', 'rzp_test_fixture'],
  ['RAZORPAY_KEY_SECRET', ''],
  ['SIGNUP_PAYMENT_MODE', 'mock'],
  ['TENANT_OTP_DEV_CODE', 'fixture'],
])('rejects unsafe production setting %s', (key, value) => {
  process.env[key] = value;
  expect(validateProductionSecurityConfig).toThrow('Production security configuration invalid');
});

it('continues to support local development', () => {
  process.env = { NODE_ENV: 'development', SEED_DEMO_ACCOUNTS: 'true' };
  expect(validateProductionSecurityConfig).not.toThrow();
});
