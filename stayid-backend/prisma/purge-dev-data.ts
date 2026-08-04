/**
 * Removes seed / dev test accounts and their operational data.
 * Keeps platform catalog: roles, permissions, plans, amenities, complaint categories.
 *
 * Run: npm run db:purge-dev
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_DEV_OWNER_EMAILS = [
  'owner.dev@stayid-temp.local',
  'owner@sunrise.pg',
];

const DEFAULT_DEV_ADMIN_EMAILS = [
  'admin.dev@stayid-temp.local',
  'admin@stayid.app',
];

function collectDevEmails(defaults: string[]): string[] {
  const fromEnv =
    process.env.SEED_OWNER_EMAIL && defaults === DEFAULT_DEV_OWNER_EMAILS
      ? [process.env.SEED_OWNER_EMAIL]
      : process.env.SEED_ADMIN_EMAIL && defaults === DEFAULT_DEV_ADMIN_EMAILS
        ? [process.env.SEED_ADMIN_EMAIL]
        : [];
  return [...new Set([...defaults, ...fromEnv].map((e) => e.trim().toLowerCase()).filter(Boolean))];
}

async function purgeAuthUserByEmail(email: string) {
  const auth = await prisma.usersAuth.findUnique({ where: { email } });
  if (!auth) return;

  await prisma.session.deleteMany({ where: { authUserId: auth.authUserId } });
  await prisma.userRole.deleteMany({ where: { authUserId: auth.authUserId } });
  await prisma.trustedDevice.deleteMany({ where: { authUserId: auth.authUserId } });
  await prisma.deviceVerification.deleteMany({ where: { authUserId: auth.authUserId } });
  await prisma.usersAuth.delete({ where: { authUserId: auth.authUserId } });
  // eslint-disable-next-line no-console
  console.log(`  Removed auth user: ${email}`);
}

async function purgeOwnerByEmail(email: string) {
  const owner = await prisma.owner.findUnique({ where: { email } });
  if (!owner) return;

  const ownerId = owner.ownerId;
  const properties = await prisma.property.findMany({ where: { ownerId }, select: { propertyId: true } });
  const propertyIds = properties.map((p) => p.propertyId);

  if (propertyIds.length) {
    const stays = await prisma.stay.findMany({
      where: { propertyId: { in: propertyIds } },
      select: { stayId: true },
    });
    const stayIds = stays.map((s) => s.stayId);

    if (stayIds.length) {
      await prisma.payment.deleteMany({ where: { stayId: { in: stayIds } } });
      await prisma.propertyCheckoutFeedback.deleteMany({ where: { stayId: { in: stayIds } } });
      await prisma.stayOwnerFeedback.deleteMany({ where: { stayId: { in: stayIds } } });
      await prisma.rentInvoice.deleteMany({ where: { stayId: { in: stayIds } } });
      await prisma.complaint.deleteMany({ where: { stayId: { in: stayIds } } });
      await prisma.maintenanceRequest.deleteMany({ where: { stayId: { in: stayIds } } });
      await prisma.stay.deleteMany({ where: { stayId: { in: stayIds } } });
    }

    await prisma.room.deleteMany({ where: { propertyId: { in: propertyIds } } });
    await prisma.propertyAmenity.deleteMany({ where: { propertyId: { in: propertyIds } } });
    await prisma.complaint.deleteMany({ where: { propertyId: { in: propertyIds } } });
    await prisma.maintenanceRequest.deleteMany({ where: { propertyId: { in: propertyIds } } });
    await prisma.property.deleteMany({ where: { ownerId } });
  }

  await prisma.ownerInAppNotification.deleteMany({ where: { ownerId } });
  await prisma.automationRule.deleteMany({ where: { ownerId } });
  await prisma.reminderSetting.deleteMany({ where: { ownerId } });
  await prisma.announcement.deleteMany({ where: { ownerId } });
  await prisma.notificationTemplate.deleteMany({ where: { ownerId } });
  await prisma.ownerSignup.deleteMany({ where: { ownerId } });
  await prisma.subOwner.deleteMany({ where: { ownerId } });
  await prisma.ownerSettings.deleteMany({ where: { ownerId } });

  const ownerAuth = await prisma.usersAuth.findFirst({ where: { ownerId } });
  if (ownerAuth) {
    await prisma.session.deleteMany({ where: { authUserId: ownerAuth.authUserId } });
    await prisma.userRole.deleteMany({ where: { authUserId: ownerAuth.authUserId } });
    await prisma.trustedDevice.deleteMany({ where: { authUserId: ownerAuth.authUserId } });
    await prisma.deviceVerification.deleteMany({ where: { authUserId: ownerAuth.authUserId } });
    await prisma.usersAuth.delete({ where: { authUserId: ownerAuth.authUserId } });
  }

  await prisma.owner.delete({ where: { ownerId } });
  // eslint-disable-next-line no-console
  console.log(`  Removed owner and properties: ${email}`);
}

async function purgeDevSignups() {
  const devEmails = [...collectDevEmails(DEFAULT_DEV_OWNER_EMAILS), ...collectDevEmails(DEFAULT_DEV_ADMIN_EMAILS)];
  const deleted = await prisma.ownerSignup.deleteMany({
    where: { email: { in: devEmails } },
  });
  if (deleted.count) {
    // eslint-disable-next-line no-console
    console.log(`  Removed ${deleted.count} dev signup row(s)`);
  }
}

async function main() {
  // eslint-disable-next-line no-console
  console.log('Purging dev / seed test data…');

  for (const email of collectDevEmails(DEFAULT_DEV_OWNER_EMAILS)) {
    await purgeOwnerByEmail(email);
  }

  for (const email of collectDevEmails(DEFAULT_DEV_ADMIN_EMAILS)) {
    await purgeAuthUserByEmail(email);
  }

  await purgeDevSignups();

  // eslint-disable-next-line no-console
  console.log('Purge complete. Platform catalog (roles, plans, amenities) unchanged.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
