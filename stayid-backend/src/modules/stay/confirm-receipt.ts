import { ConflictException } from '@nestjs/common';
import type { Payment, PrismaClient } from '@prisma/client';
import { effectivePaidAmount, resolvePaymentStatus } from './payment-amounts';

// Provider calls happen before this transaction. Only the matching payment
// snapshot may commit its receipt and the associated in-app notification.
export function confirmReceipt(
  prisma: PrismaClient,
  userId: string,
  snapshot: Payment,
  paidAmount: number,
  reference = snapshot.reference,
) {
  return prisma.$transaction(async (tx) => {
    const { paymentId, amount, status } = snapshot;
    if (status === 'PAID') return;
    if (status === 'WAIVED') throw new ConflictException('Payment has been waived');
    const applied = await tx.payment.updateMany({
      where: {
        paymentId, status, amount, paidAmount: snapshot.paidAmount,
        reference: snapshot.reference, stay: { userId },
      },
      data: { paidAmount, status: resolvePaymentStatus(Number(amount), paidAmount), paidAt: new Date(), reference },
    });
    if (!applied.count) {
      const current = await tx.payment.findFirst({ where: { paymentId, stay: { userId } } });
      if (current?.status === 'PAID' && current.reference === reference) return;
      throw new ConflictException('Payment changed. Refresh the balance before confirming.');
    }
    const received = paidAmount - effectivePaidAmount(snapshot);
    await tx.tenantInAppNotification.create({
      data: {
        userId,
        title: 'Payment received',
        body: `₹${received.toLocaleString('en-IN')} payment was recorded successfully.`,
        payload: { paymentId, amount: received },
      },
    });
  });
}
