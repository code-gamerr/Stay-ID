export type PaymentSummaryTenant = {
  user_id: string;
  full_name: string;
  phone: string;
  pending_amount: number;
  collected_amount: number;
  has_active_stay: boolean;
  active_stay: {
    stay_id: string;
    property_id: string;
    property_name: string;
    room_number: string;
    status: string;
    monthly_rent: number;
  } | null;
  next_month_rent: number | null;
};

export type OwnerPaymentSummaryReport = {
  generated_at: string;
  scope: 'owner' | 'platform';
  totals: {
    tenant_count: number;
    with_balance_count: number;
    total_pending: number;
    total_collected: number;
  };
  by_property: {
    property_id: string;
    property_name: string;
    pending_amount: number;
    collected_amount: number;
  }[];
  tenants: PaymentSummaryTenant[];
};
