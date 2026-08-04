export type CheckinBreakdownLine = {
  paymentType: string;
  label?: string;
  amount: number;
};

export type CheckinAdjustmentMeta = {
  type: 'DISCOUNT' | 'SURCHARGE';
  percent?: number;
  amountInr: number;
  reason: string;
  subtotalInr: number;
};

export type CheckinQrMeta = {
  qrCodeId: string;
  imageUrl: string | null;
  amountPaise: number;
  totalInr: number;
  subtotalInr?: number;
  breakdown: CheckinBreakdownLine[];
  adjustment?: CheckinAdjustmentMeta | null;
  mock: boolean;
  monthlyRent?: number;
  waived?: boolean;
};

export function parseCheckinMeta(notes: string | null): CheckinQrMeta | null {
  if (!notes?.trim()) return null;
  try {
    const parsed = JSON.parse(notes) as { checkinQr?: CheckinQrMeta };
    return parsed.checkinQr ?? null;
  } catch {
    return null;
  }
}

export function serializeCheckinMeta(meta: CheckinQrMeta): string {
  return JSON.stringify({ checkinQr: meta });
}
