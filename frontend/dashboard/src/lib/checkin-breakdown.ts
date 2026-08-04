export type CheckinBreakdownLine = {
  id: string;
  paymentType: string;
  label: string;
  amount: string;
};

export function chargeTypeLabel(paymentType: string): string {
  return (
    CHECKIN_CHARGE_TYPES.find((t) => t.value === paymentType)?.label ??
    paymentType.replace(/_/g, ' ')
  );
}

export const CHECKIN_CHARGE_TYPES: { value: string; label: string }[] = [
  { value: 'DEPOSIT', label: 'Security deposit' },
  { value: 'RENT', label: 'Rent / advance rent' },
  { value: 'TOKEN', label: 'Booking token' },
  { value: 'UTILITY', label: 'Utility / maintenance' },
  { value: 'PENALTY', label: 'Penalty / fine' },
  { value: 'DISCOUNT', label: 'Discount' },
  { value: 'SURCHARGE', label: 'Extra charge' },
  { value: 'OTHER', label: 'Other' },
];

export type RoomChargeSource = {
  room_number: string;
  monthly_rent: number;
  deposit_amount: number;
};

/** Build breakdown lines from Property → Rooms rent & deposit settings. */
export function breakdownFromRoom(room: RoomChargeSource): CheckinBreakdownLine[] {
  const lines: CheckinBreakdownLine[] = [];

  if (room.deposit_amount > 0) {
    lines.push({
      id: crypto.randomUUID(),
      paymentType: 'DEPOSIT',
      label: `Security deposit · Room ${room.room_number}`,
      amount: String(room.deposit_amount),
    });
  }

  if (room.monthly_rent > 0) {
    lines.push({
      id: crypto.randomUUID(),
      paymentType: 'RENT',
      label: `First month rent · Room ${room.room_number}`,
      amount: String(room.monthly_rent),
    });
  }

  if (lines.length > 0) return lines;

  return defaultBreakdown(0);
}

export function defaultBreakdown(monthlyRent: number): CheckinBreakdownLine[] {
  const rent = monthlyRent > 0 ? String(monthlyRent) : '';
  return [
    {
      id: crypto.randomUUID(),
      paymentType: 'DEPOSIT',
      label: 'Security deposit',
      amount: rent,
    },
    {
      id: crypto.randomUUID(),
      paymentType: 'RENT',
      label: 'First month rent',
      amount: rent,
    },
  ];
}

export function breakdownTotal(lines: CheckinBreakdownLine[]): number {
  return lines.reduce((s, l) => s + (parseFloat(l.amount) || 0), 0);
}

export function breakdownToApi(lines: CheckinBreakdownLine[]) {
  return lines
    .filter((l) => (parseFloat(l.amount) || 0) > 0)
    .map((l) => ({
      paymentType: l.paymentType,
      label: l.label.trim() || undefined,
      amount: parseFloat(l.amount),
    }));
}
