import { pendingPaymentAmount } from './payment-amounts';
import { paymentTypeLabel } from './payment-type-label';

export type OwnerBillingPolicy = {
  rentSettlementCutoffDay: number;
  lateFeePercent: number;
  lateFeeFixed: number;
  timezone: string;
};

export type SettlementPaymentInput = {
  paymentId: string;
  paymentType: string;
  amount: unknown;
  paidAmount?: unknown;
  status: string;
  dueAt: Date | null;
};

export type CheckoutSettlementLine = {
  payment_id: string;
  payment_type: string;
  label: string;
  pending_amount: number;
  late_fee: number;
  waived: boolean;
  overdue: boolean;
};

export type CheckoutSettlementResult = {
  checkout_at: string;
  checkout_day_of_month: number;
  rent_waived_by_cutoff: boolean;
  lines: CheckoutSettlementLine[];
  total_pending: number;
  total_late_fee: number;
  amount_due: number;
  deposit: { amount: number; deductions: number; status: string } | null;
  estimated_refund: number;
  policy: {
    rent_settlement_cutoff_day: number;
    late_fee_percent: number;
    late_fee_fixed: number;
    timezone: string;
  };
};

export function localDateIsoInTimezone(at: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at);
}

export function dayOfMonthInTimezone(at: Date, timeZone: string): number {
  const day = new Intl.DateTimeFormat('en-US', { timeZone, day: 'numeric' }).format(at);
  return Number(day);
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function isOverdue(dueAt: Date | null, checkoutAt: Date, timeZone: string): boolean {
  if (!dueAt) return false;
  const dueIso = localDateIsoInTimezone(dueAt, timeZone);
  const checkoutIso = localDateIsoInTimezone(checkoutAt, timeZone);
  return checkoutIso > dueIso;
}

export function defaultOwnerBillingPolicy(
  settings?: {
    rentSettlementCutoffDay?: number | null;
    lateFeePercent?: unknown;
    lateFeeFixed?: unknown;
    timezone?: string | null;
  } | null,
): OwnerBillingPolicy {
  return {
    rentSettlementCutoffDay: settings?.rentSettlementCutoffDay ?? 5,
    lateFeePercent: Number(settings?.lateFeePercent ?? 0),
    lateFeeFixed: Number(settings?.lateFeeFixed ?? 0),
    timezone: settings?.timezone ?? 'Asia/Kolkata',
  };
}

export function computeCheckoutSettlement(input: {
  checkoutAt: Date;
  payments: SettlementPaymentInput[];
  deposit: { amount: number; deductions: number; status: string } | null;
  policy: OwnerBillingPolicy;
  depositDeductionsOverride?: number;
}): CheckoutSettlementResult {
  const { checkoutAt, payments, policy } = input;
  const checkoutDay = dayOfMonthInTimezone(checkoutAt, policy.timezone);
  const rentWaivedByCutoff = checkoutDay <= policy.rentSettlementCutoffDay;

  const lines: CheckoutSettlementLine[] = [];
  let totalPending = 0;
  let totalLateFee = 0;

  for (const p of payments) {
    const pending = pendingPaymentAmount(p);
    if (pending <= 0.001) continue;

    const isRent = p.paymentType === 'RENT';
    const waived = isRent && rentWaivedByCutoff;
    const overdue = !waived && isOverdue(p.dueAt, checkoutAt, policy.timezone);
    let lateFee = 0;
    if (overdue && pending > 0) {
      lateFee = roundMoney(
        (pending * policy.lateFeePercent) / 100 + policy.lateFeeFixed,
      );
    }

    if (!waived) {
      totalPending += pending;
      totalLateFee += lateFee;
    }

    lines.push({
      payment_id: p.paymentId,
      payment_type: p.paymentType,
      label: paymentTypeLabel(p.paymentType),
      pending_amount: pending,
      late_fee: waived ? 0 : lateFee,
      waived,
      overdue,
    });
  }

  const amountDue = roundMoney(totalPending + totalLateFee);
  const deductions =
    input.depositDeductionsOverride != null
      ? Math.max(0, input.depositDeductionsOverride)
      : input.deposit?.deductions ?? 0;
  const depositAmount = input.deposit?.amount ?? 0;
  const estimatedRefund =
    input.deposit != null
      ? Math.max(0, roundMoney(depositAmount - deductions - amountDue))
      : 0;

  return {
    checkout_at: checkoutAt.toISOString(),
    checkout_day_of_month: checkoutDay,
    rent_waived_by_cutoff: rentWaivedByCutoff,
    lines,
    total_pending: roundMoney(totalPending),
    total_late_fee: roundMoney(totalLateFee),
    amount_due: amountDue,
    deposit: input.deposit
      ? { amount: depositAmount, deductions, status: input.deposit.status }
      : null,
    estimated_refund: estimatedRefund,
    policy: {
      rent_settlement_cutoff_day: policy.rentSettlementCutoffDay,
      late_fee_percent: policy.lateFeePercent,
      late_fee_fixed: policy.lateFeeFixed,
      timezone: policy.timezone,
    },
  };
}

export function paymentIdsToWaiveOnComplete(settlement: CheckoutSettlementResult): string[] {
  return settlement.lines.filter((l) => l.waived).map((l) => l.payment_id);
}
