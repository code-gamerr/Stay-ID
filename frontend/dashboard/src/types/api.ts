export type OwnerDashboardStats = {
  totalTenants: number;
  activeTenants: number;
  vacantRooms: number;
  pendingCheckins: number;
  occupancyRate: number;
  recentActivity: { text: string; time: string }[];
  alerts: { text: string; tone: string }[];
  recentPayments: { tenant: string; amount: string; status: string }[];
};

export type AdminDashboardStats = {
  totalUsers: string;
  totalProperties: string;
  openFraudCases: number;
  highRiskUsers: number;
  alerts: { text: string; time: string; level: string }[];
};

export type AdminRiskMonitoring = {
  summary: {
    high_risk_users: number;
    critical_users: number;
    medium_risk_users: number;
    open_fraud_cases: number;
    in_review_fraud_cases: number;
    risk_events_30d: number;
    low_trust_users: number;
  };
  fraud_by_risk: { risk_level: string; count: number }[];
  fraud_by_status: { status: string; count: number }[];
  high_risk_users: {
    user_id: string;
    full_name: string;
    fraud_risk_level: string;
    fraud_report_count: number;
    trust_score: number | null;
    active_stay: boolean;
    property_name: string | null;
    latest_fraud_report_at: string | null;
  }[];
  recent_risk_events: {
    risk_event_id: string;
    user_id: string;
    tenant_name: string | null;
    source: string;
    risk_level: string;
    reason: string;
    created_at: string;
  }[];
  reputation_alerts: {
    user_id: string;
    full_name: string;
    fraud_risk_level: string;
    trust_score: number;
    fraud_report_count: number;
    recalculated_at: string;
  }[];
};

export type AdminThreatMonitoring = {
  summary: {
    open_fraud_cases: number;
    in_review_fraud_cases: number;
    open_investigations: number;
    risk_events_7d: number;
    escalations_7d: number;
    repeat_offenders: number;
  };
  risk_events_by_source: { source: string; count: number }[];
  open_fraud_reports: {
    fraud_report_id: string;
    reported_user_id: string;
    tenant_name: string;
    category: string;
    description: string;
    risk_level: string;
    status: string;
    created_at: string;
  }[];
  recent_risk_events: {
    risk_event_id: string;
    user_id: string;
    tenant_name: string | null;
    source: string;
    risk_level: string;
    reason: string;
    created_at: string;
  }[];
  recent_escalations: {
    escalation_id: string;
    complaint_id: string;
    complaint_title: string;
    complaint_status: string;
    complaint_priority: string;
    property_name: string | null;
    level: number;
    reason: string;
    escalated_at: string;
  }[];
  active_investigations: {
    investigation_id: string;
    fraud_report_id: string;
    tenant_name: string;
    category: string;
    risk_level: string;
    status: string;
    opened_at: string;
  }[];
  repeat_offenders: {
    user_id: string;
    full_name: string;
    fraud_report_count: number;
    fraud_risk_level: string;
    latest_fraud_report_at: string | null;
  }[];
};

export type PropertyRow = {
  propertyId: string;
  propertyName: string;
  propertyType: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  totalRooms: number;
  roomCount: number;
};

export type RoomRow = {
  room_id: string;
  room_number: string;
  floor: string | null;
  capacity: number;
  occupied_count: number;
  pending_checkins?: number;
  available_slots: number;
  monthly_rent: number;
  deposit_amount: number;
  status: string;
  tenant: {
    user_id: string;
    full_name: string;
    phone: string;
    stay_id: string;
    checkin_at: string;
    stay_status: string;
  } | null;
};

export type StayRow = {
  stay_id: string;
  user_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  property_id: string;
  property_name: string;
  property_type?: string;
  property_type_label?: string;
  city?: string;
  state?: string;
  address?: string;
  room_id: string;
  room_number: string;
  monthly_rent?: number;
  status: string;
  checkin_at: string;
  checkout_completed_at?: string | null;
  checkout_stage: string;
  checkout_requested_at: string | null;
  is_your_property?: boolean;
};

export type StayDetail = StayRow & {
  checkout_completed_at: string | null;
  payments: {
    payment_id: string;
    amount: number;
    paid_amount: number;
    pending_amount: number;
    payment_type: string;
    status: string;
    due_at: string | null;
    paid_at: string | null;
    reference: string | null;
  }[];
  deposit: { amount: number; status: string; deductions: number } | null;
};

export type PaymentRow = {
  payment_id: string;
  stay_id: string;
  user_id?: string;
  tenant: string;
  property_id?: string;
  property_name: string;
  room: string;
  payment_type: string;
  amount: number;
  paid_amount: number;
  pending_amount: number;
  status: string;
  due_at: string | null;
  paid_at: string | null;
  reference: string | null;
};

export type AmenityCatalogRow = {
  amenityId: string;
  key: string;
  label: string;
  category: string;
  isActive: boolean;
};

export type PropertyAmenityRow = {
  propertyId: string;
  amenityId: string;
  isAvailable: boolean;
  isPaid: boolean;
  notes: string | null;
  amenity: AmenityCatalogRow;
};

export type OwnerReportData = {
  from?: string;
  to?: string;
  occupancyTrend: { date: string; occupied: number }[];
  revenueByMonth: { month: string; amount: number }[];
  duesSummary: {
    overdueCount: number;
    pendingCount: number;
    overdueAmount: number;
    pendingAmount: number;
  };
  propertyBreakdown: {
    propertyId: string;
    propertyName: string;
    paidAmount: number;
    pendingAmount: number;
  }[];
};

export type OwnerProfile = {
  owner_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  business_name: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  support_phone: string | null;
  about: string | null;
  is_verified: boolean;
  property_count: number;
  settings: {
    notifyCheckin: boolean;
    notifyCheckout: boolean;
    notifyPaymentOverdue: boolean;
    notifyFraud: boolean;
    rentSettlementCutoffDay?: number;
    lateFeePercent?: number;
    lateFeeFixed?: number;
    timezone: string | null;
    locale: string | null;
  } | null;
};

export type FraudReportRow = {
  fraud_report_id: string;
  reported_user_id: string;
  tenant_name: string;
  category: string;
  description: string;
  risk_level: string;
  status: string;
  property_id: string | null;
  stay_id: string | null;
  created_at: string;
};

export type AuthMe = {
  auth_user_id: string;
  email: string | null;
  roles: string[];
  owner_id: string | null;
  identity_user_id: string | null;
  is_sub_owner?: boolean;
  nav_keys?: string[];
  sub_owner_name?: string | null;
  permissions?: string[];
};

export type AdminDbTableMeta = {
  key: string;
  label: string;
  group: string;
};

export type AdminDbBrowseResult = {
  key: string;
  label: string;
  group: string;
  columns: string[];
  rows: Record<string, unknown>[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};
