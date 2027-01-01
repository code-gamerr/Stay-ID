import type { PrismaClient } from '@prisma/client';
import { firstRentDueAfterCheckin, followingRentDue, toDateKey } from '../../shared/rent-due-date';

export const openRentFilter = {
  paymentType: 'RENT',
  status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
};

export function scheduleRent(prisma: PrismaClient, stayId: string) {
  return prisma.$transaction(async (tx) => {
    // A second worker must see the first worker's committed charge.
    await tx.$queryRaw`SELECT stay_id FROM stay.stays WHERE stay_id = ${stayId}::uuid FOR UPDATE`;
    const stay = await tx.stay.findFirst({
      where: { stayId, status: 'ACTIVE', payments: { none: openRentFilter } },
      select: {
        checkinAt: true,
        room: { select: { monthlyRent: true } },
        payments: {
          where: { paymentType: 'RENT', dueAt: { not: null } },
          orderBy: { dueAt: 'desc' },
          select: { dueAt: true },
          take: 1,
        },
      },
    });
    if (!stay || !stay.room.monthlyRent.gt(0)) return;
    const previous = stay.payments[0]?.dueAt;
    const dueAt = previous
      ? followingRentDue(stay.checkinAt, previous)
      : firstRentDueAfterCheckin(stay.checkinAt);
    return tx.payment.create({
      data: {
        stayId, amount: stay.room.monthlyRent, paidAmount: 0,
        paymentType: 'RENT', status: 'PENDING', dueAt,
        reference: `rent-cycle:${toDateKey(dueAt)}`,
      },
    });
  });
}
