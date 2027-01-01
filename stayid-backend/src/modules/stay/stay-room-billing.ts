import type { Prisma } from '@prisma/client';
import { firstRentDueAfterCheckin } from '../../shared/rent-due-date';
import { effectivePaidAmount, pendingPaymentAmount, resolvePaymentStatus } from './payment-amounts';

type RoomRates = {
  roomNumber: string;
  monthlyRent: number;
  depositAmount: number;
};

type Tx = Prisma.TransactionClient;

export type RoomBillingSyncResult = {
  old_monthly_rent: number;
  new_monthly_rent: number;
  old_deposit: number;
  new_deposit: number;
  rent_payments_updated: number;
  deposit_top_up_created: boolean;
  deposit_top_up_amount: number;
};

export async function syncBillingAfterRoomTransfer(
  tx: Tx,
  stayId: string,
  oldRoom: RoomRates,
  newRoom: RoomRates,
): Promise<RoomBillingSyncResult> {
  const result: RoomBillingSyncResult = {
    old_monthly_rent: oldRoom.monthlyRent,
    new_monthly_rent: newRoom.monthlyRent,
    old_deposit: oldRoom.depositAmount,
    new_deposit: newRoom.depositAmount,
    rent_payments_updated: 0,
    deposit_top_up_created: false,
    deposit_top_up_amount: 0,
  };

  if (oldRoom.monthlyRent !== newRoom.monthlyRent) {
    const rentPayments = await tx.payment.findMany({
      where: {
        stayId,
        paymentType: 'RENT',
        status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
      },
    });

    for (const payment of rentPayments) {
      const paid = effectivePaidAmount(payment);
      await tx.payment.update({
        where: { paymentId: payment.paymentId },
        data: {
          amount: newRoom.monthlyRent,
          status: resolvePaymentStatus(newRoom.monthlyRent, paid),
          reference: payment.reference
            ? `${payment.reference}|transfer:${newRoom.roomNumber}`
            : `room-transfer:${newRoom.roomNumber}`,
        },
      });
      result.rent_payments_updated += 1;
    }

    if (newRoom.monthlyRent > 0 && rentPayments.length === 0) {
      const stay = await tx.stay.findUnique({
        where: { stayId },
        select: { checkinAt: true },
      });
      const nextDue = firstRentDueAfterCheckin(stay?.checkinAt ?? new Date());
      await tx.payment.create({
        data: {
          stayId,
          amount: newRoom.monthlyRent,
          paidAmount: 0,
          paymentType: 'RENT',
          status: 'PENDING',
          dueAt: nextDue,
          reference: `room-transfer-rent:${newRoom.roomNumber}`,
        },
      });
      result.rent_payments_updated += 1;
    }
  }

  if (oldRoom.depositAmount !== newRoom.depositAmount) {
    const deposit = await tx.deposit.findUnique({ where: { stayId } });
    if (deposit) {
      const held = Number(deposit.amount);
      await tx.deposit.update({
        where: { stayId },
        data: { amount: newRoom.depositAmount },
      });

      if (newRoom.depositAmount > held) {
        const topUp = newRoom.depositAmount - held;
        const pendingDeposit = await tx.payment.findFirst({
          where: {
            stayId,
            paymentType: 'DEPOSIT',
            status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
            reference: { contains: 'room-transfer-deposit' },
          },
        });

        if (pendingDeposit) {
          const paid = effectivePaidAmount(pendingDeposit);
          await tx.payment.update({
            where: { paymentId: pendingDeposit.paymentId },
            data: {
              amount: topUp + paid,
              status: resolvePaymentStatus(topUp + paid, paid),
            },
          });
        } else {
          await tx.payment.create({
            data: {
              stayId,
              amount: topUp,
              paidAmount: 0,
              paymentType: 'DEPOSIT',
              status: 'PENDING',
              reference: `room-transfer-deposit:${newRoom.roomNumber}`,
            },
          });
        }
        result.deposit_top_up_created = true;
        result.deposit_top_up_amount = topUp;
      }
    }
  }

  return result;
}

export function pendingRentTotal(
  payments: { paymentType: string; amount: unknown; paidAmount?: unknown; status: string }[],
) {
  return payments
    .filter((p) => p.paymentType === 'RENT')
    .reduce((sum, p) => sum + pendingPaymentAmount(p), 0);
}
