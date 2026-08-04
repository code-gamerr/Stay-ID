export type TenantPaymentSummary = {
  user_id: string;
  full_name: string;
  has_active_stay: boolean;
  active_stay: {
    stay_id: string;
    property_name: string;
    room_number: string;
    status: string;
  } | null;
  next_month: {
    amount: number;
    monthly_rent: number;
    due_date: string;
    period_label: string;
  } | null;
  current_balance: {
    total_pending: number;
    items: {
      payment_id: string;
      reason: string;
      payment_type: string;
      pending_amount: number;
      due_at: string | null;
    }[];
  };
  payment_history: {
    payment_id: string;
    reason: string;
    payment_type: string;
    property_name: string;
    total_amount: number;
    paid_amount: number;
    pending_amount: number;
    status: string;
    paid_at: string | null;
    reference: string | null;
    due_at: string | null;
    recorded_at: string;
  }[];
};
