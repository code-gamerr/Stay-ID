import { BadRequestException } from '@nestjs/common';

export type CheckinAdjustmentInput = {
  type: 'DISCOUNT' | 'SURCHARGE';
  /** Required when type is DISCOUNT (0–100). */
  percent?: number;
  /** Required when type is SURCHARGE (INR). */
  amount?: number;
  reason: string;
};

export type CheckinBreakdownLine = {
  paymentType: string;
  label: string;
  amount: number;
};

export type CheckinAdjustmentMeta = {
  type: 'DISCOUNT' | 'SURCHARGE';
  percent?: number;
  amountInr: number;
  reason: string;
  subtotalInr: number;
};

export type CheckinTotalsResult = {
  subtotalInr: number;
  totalInr: number;
  deltaInr: number;
  displayBreakdown: CheckinBreakdownLine[];
  paymentBreakdown: CheckinBreakdownLine[];
  adjustment: CheckinAdjustmentMeta | null;
};

function roundInr(n: number): number {
  return Math.round(n * 100) / 100;
}

function allocateDiscountProportionally(
  lines: CheckinBreakdownLine[],
  discountInr: number,
): CheckinBreakdownLine[] {
  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  if (subtotal <= 0 || discountInr <= 0) return lines;

  let allocated = 0;
  return lines.map((line, i) => {
    const isLast = i === lines.length - 1;
    const share = isLast
      ? discountInr - allocated
      : roundInr((line.amount / subtotal) * discountInr);
    allocated += share;
    return { ...line, amount: roundInr(Math.max(0, line.amount - share)) };
  });
}

export function computeCheckinTotals(
  baseLines: CheckinBreakdownLine[],
  adjustment?: CheckinAdjustmentInput | null,
): CheckinTotalsResult {
  const subtotalInr = roundInr(baseLines.reduce((s, l) => s + l.amount, 0));
  if (subtotalInr <= 0) {
    throw new BadRequestException('Add at least one charge with amount greater than zero');
  }

  if (!adjustment) {
    return {
      subtotalInr,
      totalInr: subtotalInr,
      deltaInr: 0,
      displayBreakdown: baseLines,
      paymentBreakdown: baseLines,
      adjustment: null,
    };
  }

  const reason = adjustment.reason?.trim();
  if (!reason || reason.length < 3) {
    throw new BadRequestException('Provide a reason (at least 3 characters) for the adjustment');
  }

  let deltaInr = 0;
  let adjustmentMeta: CheckinAdjustmentMeta;

  if (adjustment.type === 'DISCOUNT') {
    const percent = adjustment.percent;
    if (percent == null || percent <= 0 || percent > 100) {
      throw new BadRequestException('Discount percent must be between 0 and 100');
    }
    deltaInr = -roundInr((subtotalInr * percent) / 100);
    if (deltaInr === 0) {
      throw new BadRequestException('Discount amount is too small for this subtotal');
    }
    adjustmentMeta = {
      type: 'DISCOUNT',
      percent,
      amountInr: Math.abs(deltaInr),
      reason,
      subtotalInr,
    };
  } else {
    const extra = adjustment.amount;
    if (extra == null || extra <= 0) {
      throw new BadRequestException('Extra charge amount must be greater than zero');
    }
    deltaInr = roundInr(extra);
    adjustmentMeta = {
      type: 'SURCHARGE',
      amountInr: deltaInr,
      reason,
      subtotalInr,
    };
  }

  const totalInr = roundInr(subtotalInr + deltaInr);
  if (totalInr < 0) {
    throw new BadRequestException('Total after adjustment cannot be negative');
  }
  if (totalInr === 0) {
    const isFullDiscount =
      adjustment.type === 'DISCOUNT' && adjustment.percent != null && adjustment.percent >= 100;
    if (!isFullDiscount) {
      throw new BadRequestException('Total after adjustment must be greater than zero');
    }
  } else if (totalInr <= 0) {
    throw new BadRequestException('Total after adjustment must be greater than zero');
  }

  const adjustmentLabel =
    adjustment.type === 'DISCOUNT'
      ? `Discount ${adjustmentMeta.percent}% — ${reason}`
      : `Extra charge — ${reason}`;

  const displayBreakdown: CheckinBreakdownLine[] = [
    ...baseLines,
    {
      paymentType: adjustment.type,
      label: adjustmentLabel,
      amount: Math.abs(deltaInr),
    },
  ];

  let paymentBreakdown: CheckinBreakdownLine[];
  if (adjustment.type === 'DISCOUNT') {
    paymentBreakdown = allocateDiscountProportionally(baseLines, Math.abs(deltaInr));
  } else {
    paymentBreakdown = [
      ...baseLines,
      {
        paymentType: 'SURCHARGE',
        label: adjustmentLabel,
        amount: deltaInr,
      },
    ];
  }

  const paymentSum = roundInr(paymentBreakdown.reduce((s, l) => s + l.amount, 0));
  if (Math.abs(paymentSum - totalInr) > 0.02) {
    throw new BadRequestException('Could not apply adjustment to payment breakdown');
  }

  return {
    subtotalInr,
    totalInr,
    deltaInr,
    displayBreakdown,
    paymentBreakdown,
    adjustment: adjustmentMeta,
  };
}
