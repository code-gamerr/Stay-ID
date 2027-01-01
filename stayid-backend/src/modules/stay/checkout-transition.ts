import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

// Keep tenant, stay and payment locks in the same order as room transfers.
export async function lockCurrentStay(tx: Prisma.TransactionClient, stayId: string) {
  const row = await tx.stay.findUnique({ where: { stayId }, select: { userId: true } });
  if (!row) throw new NotFoundException('Stay not found');
  await tx.$queryRaw`SELECT user_id FROM identity.users WHERE user_id = ${row.userId}::uuid FOR UPDATE`;
  await tx.$queryRaw`SELECT stay_id FROM stay.stays WHERE stay_id = ${stayId}::uuid FOR UPDATE`;
  const current = await tx.activeStayStatus.findUnique({ where: { userId: row.userId } });
  if (!current?.activeStay || current.currentStayId !== stayId) {
    throw new BadRequestException('Stay is no longer current');
  }
  return row.userId;
}

export async function requestCurrentCheckout(tx: Prisma.TransactionClient, stayId: string) {
  const userId = await lockCurrentStay(tx, stayId);
  const stay = await tx.stay.findUniqueOrThrow({ where: { stayId } });
  if (stay.status !== 'ACTIVE') throw new BadRequestException('Stay is not active');
  await tx.activeStayStatus.update({
    where: { userId },
    data: { checkoutStage: 'REQUESTED' },
  });
  return tx.stay.update({
    where: { stayId },
    data: { status: 'CHECKOUT_PENDING', checkoutStage: 'REQUESTED', checkoutRequestedAt: new Date() },
  });
}

export async function lockStayPayments(tx: Prisma.TransactionClient, stayId: string) {
  await tx.$queryRaw`SELECT payment_id FROM stay.payments
    WHERE stay_id = ${stayId}::uuid ORDER BY payment_id FOR UPDATE`;
}
