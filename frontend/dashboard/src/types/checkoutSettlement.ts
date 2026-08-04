export type CheckoutSettlementLine = {
  payment_id: string;
  payment_type: string;
  label: string;
  pending_amount: number;
  late_fee: number;
  waived: boolean;
  overdue: boolean;
};

export type CheckoutSettlement = {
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
