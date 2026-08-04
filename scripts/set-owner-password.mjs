/**
 * One-shot: set owner.dev password in the DB pointed at by DATABASE_URL.
 * Usage: DATABASE_URL=... node scripts/set-owner-password.mjs [password]
 */
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const email = process.env.SEED_OWNER_EMAIL || 'owner.dev@stayid-temp.local';
const password = process.argv[2] || process.env.SEED_OWNER_PASSWORD || 'StayIdOwner2026';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const prisma = new PrismaClient();
const hash = await bcrypt.hash(password, 12);
const updated = await prisma.usersAuth.update({
  where: { email },
  data: { passwordHash: hash },
});
console.log(`Updated password for ${updated.email}`);
await prisma.$disconnect();
