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
  monthly_rent: number;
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
  room_id: string;
  room_number: string;
  status: string;
  checkin_at: string;
  checkout_stage: string;
  checkout_requested_at: string | null;
};

export type StayDetail = StayRow & {
  checkout_completed_at: string | null;
  payments: {
    payment_id: string;
    amount: number;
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
  tenant: string;
  property_name: string;
  room: string;
  payment_type: string;
  amount: number;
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
