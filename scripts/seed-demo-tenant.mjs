/**
 * Create / refresh a demo tenant for mobile PIN login.
 * Usage: DATABASE_URL=... node scripts/seed-demo-tenant.mjs
 */
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const phone = (process.env.SEED_TENANT_PHONE || '9876543210').replace(/\D/g, '').slice(-10);
const pin = process.env.SEED_TENANT_PIN || '1234';
const fullName = process.env.SEED_TENANT_NAME || 'Demo Tenant';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const prisma = new PrismaClient();

function fakeAadhaarMaterial(seed) {
  const hash = createHash('sha256').update(`demo-aadhaar:${seed}`).digest('hex');
  const encrypted = Buffer.from(`demo-enc:${seed}:${randomBytes(8).toString('hex')}`).toString('base64');
  return { hash, encrypted };
}

try {
  const tenantRole = await prisma.role.findUnique({ where: { roleKey: 'TENANT' } });
  if (!tenantRole) throw new Error('TENANT role missing — run seed first');

  let identity = await prisma.user.findFirst({
    where: { OR: [{ phone }, { phone: { endsWith: phone } }] },
  });

  if (!identity) {
    const { hash, encrypted } = fakeAadhaarMaterial(phone);
    identity = await prisma.user.create({
      data: {
        fullName,
        phone,
        aadhaarHash: hash,
        aadhaarEncrypted: encrypted,
        status: 'ACTIVE',
        verification: {
          create: {
            aadhaarVerified: true,
            phoneVerified: true,
          },
        },
      },
    });
  } else {
    identity = await prisma.user.update({
      where: { userId: identity.userId },
      data: { fullName, phone },
    });
    await prisma.verification.upsert({
      where: { userId: identity.userId },
      create: {
        userId: identity.userId,
        aadhaarVerified: true,
        phoneVerified: true,
      },
      update: { aadhaarVerified: true, phoneVerified: true },
    });
  }

  const pinHash = await bcrypt.hash(pin, 10);
  const passwordHash = await bcrypt.hash(`tenant-${phone}`, 12);

  let auth = await prisma.usersAuth.findFirst({
    where: {
      OR: [{ phone }, { identityUserId: identity.userId }],
    },
  });

  if (!auth) {
    auth = await prisma.usersAuth.create({
      data: {
        phone,
        identityUserId: identity.userId,
        passwordHash,
        loginPinHash: pinHash,
        isActive: true,
      },
    });
  } else {
    auth = await prisma.usersAuth.update({
      where: { authUserId: auth.authUserId },
      data: {
        phone,
        identityUserId: identity.userId,
        loginPinHash: pinHash,
        isActive: true,
      },
    });
  }

  const existingRole = await prisma.userRole.findFirst({
    where: { authUserId: auth.authUserId, roleId: tenantRole.roleId },
  });
  if (!existingRole) {
    await prisma.userRole.create({
      data: { authUserId: auth.authUserId, roleId: tenantRole.roleId },
    });
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        phone,
        pin,
        fullName,
        identityUserId: identity.userId,
        authUserId: auth.authUserId,
        howToLogin: 'Mobile app → I\'m a Tenant → Sign in with 4-digit PIN',
      },
      null,
      2,
    ),
  );
} finally {
  await prisma.$disconnect();
}
