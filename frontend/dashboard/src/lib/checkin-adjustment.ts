export type CheckinAdjustmentKind = 'none' | 'discount' | 'surcharge';

export type CheckinAdjustmentState = {
  kind: CheckinAdjustmentKind;
  percent: string;
  extraAmount: string;
  reason: string;
};

export const defaultCheckinAdjustment = (): CheckinAdjustmentState => ({
  kind: 'none',
  percent: '',
  extraAmount: '',
  reason: '',
});

function roundInr(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeCheckinDisplayTotal(
  subtotal: number,
  adjustment: CheckinAdjustmentState,
): { subtotal: number; delta: number; total: number; valid: boolean; error?: string } {
  if (adjustment.kind === 'none') {
    return { subtotal, delta: 0, total: subtotal, valid: subtotal > 0 };
  }

  const reason = adjustment.reason.trim();
  if (reason.length < 3) {
    return { subtotal, delta: 0, total: subtotal, valid: false, error: 'Enter a reason (at least 3 characters).' };
  }

  if (adjustment.kind === 'discount') {
    const percent = parseFloat(adjustment.percent);
    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) {
      return {
        subtotal,
        delta: 0,
        total: subtotal,
        valid: false,
        error: 'Enter a discount between 1 and 100%.',
      };
    }
    const delta = -roundInr((subtotal * percent) / 100);
    const total = roundInr(subtotal + delta);
    if (total < 0) {
      return { subtotal, delta, total, valid: false, error: 'Total after discount cannot be negative.' };
    }
    if (total === 0 && percent === 100) {
      return { subtotal, delta, total: 0, valid: true };
    }
    if (total <= 0) {
      return { subtotal, delta, total, valid: false, error: 'Total after discount must be greater than zero.' };
    }
    return { subtotal, delta, total, valid: true };
  }

  const extra = parseFloat(adjustment.extraAmount);
  if (!Number.isFinite(extra) || extra <= 0) {
    return {
      subtotal,
      delta: 0,
      total: subtotal,
      valid: false,
      error: 'Enter an extra amount greater than zero.',
    };
  }
  const delta = roundInr(extra);
  return { subtotal, delta, total: roundInr(subtotal + delta), valid: true };
}

export function adjustmentToApi(adjustment: CheckinAdjustmentState) {
  if (adjustment.kind === 'none') return undefined;
  const reason = adjustment.reason.trim();
  if (adjustment.kind === 'discount') {
    return {
      type: 'DISCOUNT' as const,
      percent: parseFloat(adjustment.percent),
      reason,
    };
  }
  return {
    type: 'SURCHARGE' as const,
    amount: parseFloat(adjustment.extraAmount),
    reason,
  };
}

export function adjustmentSummaryLabel(adjustment: CheckinAdjustmentState): string | null {
  if (adjustment.kind === 'none') return null;
  const reason = adjustment.reason.trim();
  if (adjustment.kind === 'discount') {
    const p = parseFloat(adjustment.percent);
    if (!Number.isFinite(p)) return null;
    return `Discount ${p}% — ${reason}`;
  }
  const extra = parseFloat(adjustment.extraAmount);
  if (!Number.isFinite(extra)) return null;
  return `Extra charge — ${reason}`;
}
