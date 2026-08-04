const LABELS: Record<string, string> = {
  RENT: 'Monthly rent',
  DEPOSIT: 'Security deposit',
  UTILITY: 'Utility / maintenance',
  PENALTY: 'Penalty / fine',
  DISCOUNT: 'Discount',
  SURCHARGE: 'Extra charge',
};

export function paymentTypeLabel(paymentType: string): string {
  return LABELS[paymentType] ?? paymentType.replace(/_/g, ' ');
}
