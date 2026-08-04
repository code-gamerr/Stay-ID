export function effectivePaidAmount(payment: {
  amount: unknown;
  paidAmount?: unknown;
  status: string;
}): number {
  const total = Number(payment.amount);
  const raw = Number(payment.paidAmount ?? 0);
  if (raw > 0) return Math.min(raw, total);
  return payment.status === 'PAID' ? total : 0;
}

export function pendingPaymentAmount(payment: {
  amount: unknown;
  paidAmount?: unknown;
  status: string;
}): number {
  return Math.max(0, Number(payment.amount) - effectivePaidAmount(payment));
}

export function resolvePaymentStatus(total: number, paid: number): string {
  if (paid <= 0) return 'PENDING';
  if (paid >= total - 0.001) return 'PAID';
  return 'PARTIAL';
}
