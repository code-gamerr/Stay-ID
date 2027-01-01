import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma: PrismaClient = new PrismaClient();

const PERMISSIONS = [
  ['identity:read', 'Read tenant identity'],
  ['identity:write', 'Create and update tenants'],
  ['stay:checkin', 'Check-in tenants'],
  ['stay:checkout', 'Checkout workflow'],
  ['property:manage', 'Manage properties and rooms'],
  ['threat:report', 'Report fraud'],
  ['threat:investigate', 'Investigate fraud platform-wide'],
  ['audit:read', 'Read audit logs'],
  ['admin:owners', 'Provision and manage PG owner accounts'],
  ['tenant:read', 'Read own stay and profile'],
  ['tenant:write', 'Update own tenant profile'],
  ['tenant:pay', 'View and pay own rent'],
  ['tenant:complaint', 'Raise and view own complaints'],
] as const;

const OWNER_PERMISSION_KEYS = [
  'identity:read',
  'identity:write',
  'stay:checkin',
  'stay:checkout',
  'property:manage',
  'threat:report',
] as const;

const ADMIN_PERMISSION_KEYS = [
  'admin:owners',
  'threat:investigate',
  'audit:read',
  'identity:read',
] as const;

const TENANT_PERMISSION_KEYS = [
  'tenant:read',
  'tenant:write',
  'tenant:pay',
  'tenant:complaint',
] as const;

const AMENITIES = [
  ['WIFI', 'Wi-Fi', 'CONNECTIVITY'],
  ['POWER_BACKUP', 'Power Backup', 'UTILITY'],
  ['HOUSEKEEPING', 'Housekeeping', 'SERVICE'],
  ['LAUNDRY', 'Laundry', 'SERVICE'],
  ['FOOD', 'Food / Mess', 'SERVICE'],
  ['CCTV', 'CCTV', 'SECURITY'],
  ['BIOMETRIC_ACCESS', 'Biometric Access', 'SECURITY'],
  ['PARKING', 'Parking', 'UTILITY'],
  ['HOT_WATER', 'Hot Water', 'UTILITY'],
  ['GYM', 'Gym', 'LIFESTYLE'],
] as const;

async function assignPermissions(roleId: string, keys: readonly string[]) {
  const perms = await prisma.permission.findMany({
    where: { permissionKey: { in: [...keys] } },
  });
  for (const p of perms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId, permissionId: p.permissionId } },
      create: { roleId, permissionId: p.permissionId },
      update: {},
    });
  }
}

async function seedPlatformCatalog() {
  for (const [permissionKey, description] of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { permissionKey },
      create: { permissionKey, description },
      update: { description },
    });
  }

  const ownerRole = await prisma.role.upsert({
    where: { roleKey: 'OWNER' },
    create: { roleKey: 'OWNER', displayName: 'PG / Property Owner' },
    update: { displayName: 'PG / Property Owner' },
  });

  const adminRole = await prisma.role.upsert({
    where: { roleKey: 'ADMIN' },
    create: { roleKey: 'ADMIN', displayName: 'Platform Administrator' },
    update: { displayName: 'Platform Administrator' },
  });

  const subOwnerRole = await prisma.role.upsert({
    where: { roleKey: 'SUB_OWNER' },
    create: { roleKey: 'SUB_OWNER', displayName: 'PG Sub-owner (delegated access)' },
    update: { displayName: 'PG Sub-owner (delegated access)' },
  });

  const tenantRole = await prisma.role.upsert({
    where: { roleKey: 'TENANT' },
    create: { roleKey: 'TENANT', displayName: 'PG Tenant / Student' },
    update: { displayName: 'PG Tenant / Student' },
  });

  await assignPermissions(ownerRole.roleId, OWNER_PERMISSION_KEYS);
  await assignPermissions(adminRole.roleId, ADMIN_PERMISSION_KEYS);
  await assignPermissions(subOwnerRole.roleId, []);
  await assignPermissions(tenantRole.roleId, TENANT_PERMISSION_KEYS);

  for (const [planKey, displayName, monthlyInr, maxProperties, maxBeds, description] of [
    ['STARTER', 'Starter', 999, 2, 50, 'Single property operators'],
    ['GROWTH', 'Growth', 2499, 10, 500, 'Multi-property PG chains'],
  ] as const) {
    await prisma.subscriptionPlanConfig.upsert({
      where: { planKey },
      create: {
        planKey,
        displayName,
        monthlyInr,
        annualDiscountPercent: 20,
        maxProperties,
        maxBeds,
        description,
        isActive: true,
      },
      update: { displayName, monthlyInr, maxProperties, maxBeds, description },
    });
  }

  for (const [key, label, category] of AMENITIES) {
    await prisma.amenityCatalog.upsert({
      where: { key },
      create: { key, label, category },
      update: { label, category, isActive: true },
    });
  }

  const COMPLAINT_CATEGORIES = [
    ['NOISE', 'Noise complaint', 'General'],
    ['CLEANLINESS', 'Cleanliness', 'Maintenance'],
    ['WATER', 'Water supply', 'Utilities'],
    ['ELECTRICITY', 'Power / electricity', 'Utilities'],
    ['MAINTENANCE', 'Room maintenance', 'Maintenance'],
    ['BEHAVIOR', 'Tenant behavior', 'Conduct'],
  ] as const;

  for (const [key, label, description] of COMPLAINT_CATEGORIES) {
    await prisma.complaintCategory.upsert({
      where: { key },
      create: { key, label, description },
      update: { label, description, isActive: true },
    });
  }

  return { ownerRole, adminRole };
}

async function seedAdminAccount(adminRoleId: string) {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword) {
    // eslint-disable-next-line no-console
    console.log('  Skipping admin account (set SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD to bootstrap).');
    return;
  }

  const production = process.env.NODE_ENV === 'production';
  if (production && adminPassword.length < 20) throw new Error('Use a strong one-time admin password of at least 20 characters');
  if (production && await prisma.usersAuth.findUnique({ where: { email: adminEmail } })) {
    console.log('Existing production account left unchanged.');
    return;
  }
  const adminHash = await bcrypt.hash(adminPassword, 12);
  const adminAuth = production
    ? await prisma.usersAuth.create({ data: { email: adminEmail, passwordHash: adminHash, isActive: true } })
    : await prisma.usersAuth.upsert({
        where: { email: adminEmail },
        create: { email: adminEmail, passwordHash: adminHash, isActive: true },
        update: { passwordHash: adminHash, isActive: true },
      });

  const adminUserRole = await prisma.userRole.findFirst({
    where: { authUserId: adminAuth.authUserId, roleId: adminRoleId },
  });
  if (!adminUserRole) {
    await prisma.userRole.create({
      data: { authUserId: adminAuth.authUserId, roleId: adminRoleId },
    });
  }

  // eslint-disable-next-line no-console
  console.log(`  Admin account ready: ${adminEmail}`);
}

async function seedDemoOwner(ownerRoleId: string) {
  const demoOwnerPassword = process.env.SEED_OWNER_PASSWORD ?? 'password123';
  const demoHash = await bcrypt.hash(demoOwnerPassword, 12);
  const demoEmail = process.env.SEED_OWNER_EMAIL ?? 'owner@sunrise.pg';

  const pgOwner = await prisma.owner.upsert({
    where: { email: demoEmail },
    create: {
      fullName: 'Sunrise PG Owner',
      phone: '+919999999999',
      email: demoEmail,
      businessName: 'Sunrise PG',
      isVerified: true,
    },
    update: {},
  });

  await prisma.ownerSettings.upsert({
    where: { ownerId: pgOwner.ownerId },
    create: { ownerId: pgOwner.ownerId },
    update: {},
  });

  const ownerAuth = await prisma.usersAuth.upsert({
    where: { email: demoEmail },
    create: {
      email: demoEmail,
      passwordHash: demoHash,
      ownerId: pgOwner.ownerId,
      isActive: true,
    },
    update: { passwordHash: demoHash, ownerId: pgOwner.ownerId, isActive: true },
  });

  const ownerUserRole = await prisma.userRole.findFirst({
    where: { authUserId: ownerAuth.authUserId, roleId: ownerRoleId },
  });
  if (!ownerUserRole) {
    await prisma.userRole.create({
      data: { authUserId: ownerAuth.authUserId, roleId: ownerRoleId },
    });
  }

  const existingProperty = await prisma.property.findFirst({
    where: { ownerId: pgOwner.ownerId, propertyName: 'Sunrise PG' },
  });
  if (!existingProperty) {
    await prisma.property.create({
      data: {
        ownerId: pgOwner.ownerId,
        propertyName: 'Sunrise PG',
        propertyType: 'PG',
        address: 'Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
        totalRooms: 0,
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log(`  Demo owner (local only): ${demoEmail}`);
}

function shouldSeedDemoOwner(): boolean {
  if (process.env.NODE_ENV === 'production') return false;
  if (process.env.SEED_DEMO_ACCOUNTS === 'true') return true;
  if (process.env.SEED_DEMO_ACCOUNTS === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

async function main() {
  // eslint-disable-next-line no-console
  console.log('Seeding platform catalog…');
  const { ownerRole, adminRole } = await seedPlatformCatalog();

  await seedAdminAccount(adminRole.roleId);

  if (shouldSeedDemoOwner()) {
    // eslint-disable-next-line no-console
    console.log('Seeding demo owner (development)…');
    await seedDemoOwner(ownerRole.roleId);
  } else {
    // eslint-disable-next-line no-console
    console.log('Skipping demo owner (production — use owner signup or admin provisioning).');
  }

  // eslint-disable-next-line no-console
  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
