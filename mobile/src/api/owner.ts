import { api } from '../lib/api';

export type OwnerAuthResponse = {
  accessToken: string;
  refreshToken?: string;
  email?: string | null;
  roles?: string[];
  primaryRole?: string;
  ownerId?: string | null;
  pinSet?: boolean;
  fullName?: string | null;
  businessName?: string | null;
  isSubOwner?: boolean;
  navAccess?: string[];
};

export async function ownerLogin(email: string, password: string) {
  const { data } = await api.post<OwnerAuthResponse>('/auth/login', { email, password });
  return data;
}

export async function ownerPinLogin(email: string, pin: string) {
  const { data } = await api.post<OwnerAuthResponse>('/auth/owner-pin-login', { email, pin });
  return data;
}

export async function setOwnerPin(body: { pin: string; confirmPin: string }) {
  const { data } = await api.post<{ pinSet: boolean }>('/auth/owner-pin', body);
  return data;
}

export async function ownerSignInPreview(email: string) {
  const { data } = await api.get<{ found: boolean; full_name?: string; business_name?: string | null }>(
    '/auth/owner-sign-in-preview',
    { params: { email } },
  );
  return data;
}

export async function ownerLogout() {
  try {
    await api.post('/auth/logout', {});
  } catch {
    // ignore — local session is cleared regardless
  }
}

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

export async function fetchOwnerDashboard(propertyId?: string) {
  const { data } = await api.get<OwnerDashboardStats>('/dashboard/owner', {
    params: propertyId ? { propertyId } : undefined,
  });
  return data;
}

export type OwnerPropertyRaw = {
  propertyId: string;
  propertyName: string;
  propertyType: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  totalRooms: number;
  rooms?: unknown[];
};

export async function fetchOwnerProperties() {
  const { data } = await api.get<OwnerPropertyRaw[]>('/properties');
  return data;
}

export type OwnerStayRow = {
  stay_id: string;
  user_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  property_id: string;
  property_name: string;
  property_type_label?: string;
  city?: string;
  room_id: string;
  room_number: string;
  monthly_rent?: number;
  status: string;
  checkin_at: string;
  checkout_stage?: string;
};

export async function fetchOwnerStays(params?: { propertyId?: string; status?: string }) {
  const { data } = await api.get<OwnerStayRow[]>('/stays', { params });
  return data;
}

export type OwnerPaymentRow = {
  payment_id: string;
  stay_id: string;
  tenant: string;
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

export async function fetchOwnerPayments(params?: {
  propertyId?: string;
  paidStatus?: 'paid' | 'unpaid' | 'partial' | 'overdue';
}) {
  const { data } = await api.get<OwnerPaymentRow[]>('/payments', { params });
  return data;
}

export async function createOwnerPayment(body: {
  stayId: string;
  amount: number;
  paymentType: string;
  status?: string;
  dueAt?: string;
  reference?: string;
}) {
  const { data } = await api.post<OwnerPaymentRow>('/payments', body);
  return data;
}

export async function markPaymentPaid(
  paymentId: string,
  body: {
    amountReceived: number;
    paidAt?: string;
    reference?: string;
    status?: string;
  },
) {
  const { data } = await api.patch<OwnerPaymentRow>(`/payments/${paymentId}`, {
    status: body.status ?? 'PAID',
    amountReceived: body.amountReceived,
    paidAt: body.paidAt ?? new Date().toISOString(),
    ...(body.reference ? { reference: body.reference } : {}),
  });
  return data;
}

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
};

export async function fetchOwnerProfile() {
  const { data } = await api.get<OwnerProfile>('/owners/me/profile');
  return data;
}

export type OwnerNotification = {
  notification_id: string;
  title: string;
  body: string;
  payload?: {
    trigger?: string;
    type?: string;
    verificationId?: string;
    stayId?: string;
    complaintId?: string;
    [key: string]: unknown;
  };
  read_at: string | null;
  created_at: string;
};

export async function fetchOwnerNotifications() {
  const { data } = await api.get<OwnerNotification[]>('/owners/me/notifications');
  return data;
}

export async function fetchOwnerNotificationUnreadCount() {
  const { data } = await api.get<{ count: number }>('/owners/me/notifications/unread-count');
  return data;
}

export async function markOwnerNotificationRead(notificationId: string) {
  const { data } = await api.patch<{ ok: boolean }>(
    `/owners/me/notifications/${notificationId}/read`,
  );
  return data;
}

export async function markAllOwnerNotificationsRead() {
  const { data } = await api.patch<{ ok: boolean }>('/owners/me/notifications/read-all');
  return data;
}

/** Where an owner notification should navigate in the mobile app */
export type OwnerNotifTarget =
  | { screen: 'OwnerComplaints'; complaintId?: string }
  | { screen: 'OwnerSecurity' }
  | { screen: 'OwnerPendingCheckins' }
  | { screen: 'OwnerPayments' }
  | { screen: 'OwnerMaintenance' }
  | { screen: 'OwnerNotifications' };

export function ownerNotificationTarget(n: OwnerNotification): OwnerNotifTarget {
  const type = n.payload?.type;
  const trigger = n.payload?.trigger;
  if (type === 'tenant_device_verification') return { screen: 'OwnerSecurity' };
  if (trigger === 'COMPLAINT_UPDATE' || n.payload?.complaintId) {
    return {
      screen: 'OwnerComplaints',
      complaintId: typeof n.payload?.complaintId === 'string' ? n.payload.complaintId : undefined,
    };
  }
  if (trigger === 'CHECKIN' || trigger === 'CHECKOUT') return { screen: 'OwnerPendingCheckins' };
  if (trigger === 'RENT_DUE_BEFORE' || trigger === 'RENT_DUE_AFTER' || trigger === 'PAYMENT_CONFIRMED') {
    return { screen: 'OwnerPayments' };
  }
  if (trigger === 'MAINTENANCE' || type === 'maintenance') return { screen: 'OwnerMaintenance' };
  return { screen: 'OwnerNotifications' };
}

export type OwnerRoomRow = {
  room_id: string;
  room_number: string;
  floor: number | null;
  capacity: number;
  occupied_count: number;
  pending_checkins: number;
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

export async function fetchPropertyRooms(propertyId: string, checkinUserId?: string) {
  const { data } = await api.get<OwnerRoomRow[]>(`/properties/${propertyId}/rooms`, {
    params: checkinUserId ? { checkinUserId } : undefined,
  });
  return data;
}

export type AadhaarSearchTenant = {
  user_id: string;
  full_name: string;
  phone: string;
  active_stay?: boolean;
};

export type AadhaarSearchResult = {
  found: boolean;
  tenant: AadhaarSearchTenant | null;
};

export async function searchTenantByAadhaar(aadhaar: string) {
  const { data } = await api.post<AadhaarSearchResult>('/identity/aadhaar-search', { aadhaar });
  return data;
}

export async function ownerCheckin(body: {
  userId: string;
  propertyId: string;
  roomId: string;
  bedId?: string;
  monthlyRent: number;
  depositAmount: number;
  notes?: string;
}) {
  const { data } = await api.post('/stays/checkin', body);
  return data;
}

export async function requestOwnerCheckout(stayId: string) {
  const { data } = await api.post(`/stays/${stayId}/checkout/request`);
  return data;
}

export async function completeOwnerCheckout(
  stayId: string,
  body: {
    rating: number;
    comments: string;
    tags?: string[];
    checkout_at?: string;
    notes?: string;
    deposit_deductions?: number;
  },
) {
  const { data } = await api.post(`/stays/${stayId}/checkout/complete`, body);
  return data;
}

/* ─── Web-parity owner ops ─────────────────────────────────────────── */

export type OwnerDeviceVerification = {
  verification_id: string;
  tenant_name: string | null;
  tenant_phone: string | null;
  device_label: string | null;
  ip_address: string | null;
  requested_at: string;
  expires_at: string;
};

export async function fetchOwnerDeviceVerifications() {
  const { data } = await api.get<OwnerDeviceVerification[]>('/owners/me/device-verifications');
  return data;
}

export async function approveOwnerDeviceVerification(verificationId: string) {
  const { data } = await api.post<{ ok: boolean }>(
    `/owners/me/device-verifications/${verificationId}/approve`,
  );
  return data;
}

export async function rejectOwnerDeviceVerification(verificationId: string) {
  const { data } = await api.post<{ ok: boolean }>(
    `/owners/me/device-verifications/${verificationId}/reject`,
  );
  return data;
}

export type OwnerTenantSummary = {
  user_id: string;
  full_name: string;
  phone: string;
  email?: string;
  profile_photo_url?: string | null;
  dob?: string | null;
  gender?: string | null;
  fraud_risk_level?: string;
  trust_score?: number;
  active_stay: boolean;
  current_stay_id?: string;
  current_property_id?: string;
  checkin_date?: string | null;
  current_accommodation?: {
    property_id: string;
    property_name: string;
    city: string;
    room_number: string | null;
    checkin_at: string | null;
  } | null;
  verification?: {
    aadhaar_verified: boolean;
    phone_verified: boolean;
    email_verified: boolean;
    document_verified: boolean;
  } | null;
};

export async function fetchOwnerTenantSummary(userId: string) {
  const { data } = await api.get<OwnerTenantSummary>(`/identity/tenants/${userId}/summary`);
  return data;
}

export async function registerOwnerTenant(body: Record<string, string>) {
  const { data } = await api.post<{ user_id?: string; userId?: string } & OwnerTenantSummary>(
    '/identity/tenants',
    body,
  );
  return data;
}

export async function createTenantAppInvite(identityUserId: string) {
  const { data } = await api.post<{
    tenant_name: string;
    phone: string;
    pin: string;
    login_url: string;
    expires_at: string;
  }>(`/tenant/invites/${identityUserId}`);
  return data;
}

export type OwnerTenantPaymentSummary = {
  user_id: string;
  full_name: string;
  has_active_stay: boolean;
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
    total_amount: number;
    paid_amount: number;
    pending_amount: number;
    status: string;
    paid_at: string | null;
  }[];
};

export async function fetchOwnerTenantPaymentSummary(userId: string) {
  const { data } = await api.get<OwnerTenantPaymentSummary>(
    `/identity/tenants/${userId}/payment-summary`,
  );
  return data;
}

export type OwnerAccommodationRecord = {
  stay_id: string;
  property_name: string;
  room_number: string;
  status: string;
  checkin_at: string;
  checkout_completed_at: string | null;
  is_your_property: boolean;
};

export async function fetchOwnerTenantStayHistory(userId: string) {
  const { data } = await api.get<{
    user_id: string;
    full_name: string;
    total_stays: number;
    history: OwnerAccommodationRecord[];
  }>(`/identity/tenants/${userId}/accommodation-history`);
  return data;
}

export type OwnerComplaint = {
  complaint_id: string;
  title: string;
  description: string;
  status: string;
  priority?: string;
  category?: string;
  property_name?: string;
  room_number?: string | null;
  tenant_name?: string | null;
  tenant_phone?: string | null;
  created_at: string;
};

export async function fetchOwnerComplaints(propertyId?: string) {
  const { data } = await api.get<OwnerComplaint[]>('/operations/complaints', {
    params: propertyId ? { propertyId } : undefined,
  });
  return data;
}

export async function fetchOpenComplaintsCount() {
  const { data } = await api.get<{ count: number }>('/operations/complaints/open-count');
  return data;
}

export async function updateOwnerComplaintStatus(
  complaintId: string,
  body: { status: string; message?: string },
) {
  const { data } = await api.patch(`/operations/complaints/${complaintId}/status`, body);
  return data;
}

export type OwnerMaintenanceTicket = {
  maintenance_id?: string;
  id?: string;
  title: string;
  description: string;
  status?: string;
  property_id?: string;
  property_name?: string;
  room_number?: string | null;
  created_at?: string;
};

export async function fetchOwnerMaintenance(propertyId?: string) {
  const { data } = await api.get<OwnerMaintenanceTicket[]>('/operations/maintenance', {
    params: propertyId ? { propertyId } : undefined,
  });
  return data;
}

export async function createOwnerMaintenance(body: {
  propertyId: string;
  title: string;
  description: string;
  roomId?: string;
}) {
  const { data } = await api.post('/operations/maintenance', body);
  return data;
}

export type OwnerRoomDetailed = {
  roomId: string;
  roomNumber: string;
  floor: string | null;
  capacity: number;
  monthlyRent: number;
  depositAmount: number;
  status: string;
  bedCount: number;
  occupiedCount: number;
  occupants: {
    stayId: string;
    userId: string;
    fullName: string;
    phone: string;
    checkinAt: string;
    status: string;
  }[];
};

export async function fetchOwnerRoomsDetailed(propertyId: string) {
  const { data } = await api.get<OwnerRoomDetailed[]>(`/properties/${propertyId}/rooms-detailed`);
  return data;
}

export type OwnerPaymentSummaryReport = {
  generated_at: string;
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
  tenants: {
    user_id: string;
    full_name: string;
    phone: string;
    pending_amount: number;
    collected_amount: number;
    has_active_stay: boolean;
    active_stay: {
      property_name: string;
      room_number: string;
      monthly_rent: number;
    } | null;
  }[];
};

export async function fetchOwnerPaymentSummary(params?: {
  propertyId?: string;
  balance?: 'with_due' | 'paid_up';
}) {
  const { data } = await api.get<OwnerPaymentSummaryReport>('/dashboard/owner/payment-summary', {
    params,
  });
  return data;
}

export type OwnerReportData = {
  occupancy_pct?: number;
  revenue?: number;
  dues?: number;
  [key: string]: unknown;
};

export async function fetchOwnerReports(params?: { propertyId?: string; from?: string; to?: string }) {
  const { data } = await api.get<OwnerReportData>('/dashboard/owner/reports', { params });
  return data;
}

export async function updateOwnerProfile(body: Record<string, string | undefined>) {
  const { data } = await api.patch<OwnerProfile>('/owners/me/profile', body);
  return data;
}

export async function updateOwnerSettings(body: {
  rentDueDay?: number;
  lateFeeEnabled?: boolean;
  lateFeeAmount?: number;
  notifyPayments?: boolean;
  notifyCheckins?: boolean;
}) {
  const { data } = await api.patch('/owners/me/settings', body);
  return data;
}

export async function createOwnerAnnouncement(body: {
  title: string;
  body: string;
  propertyId?: string;
}) {
  const { data } = await api.post('/communication/announcements', body);
  return data;
}

export async function fetchOwnerAnnouncements() {
  const { data } = await api.get<{ announcement_id?: string; title: string; body: string; created_at?: string }[]>(
    '/communication/announcements',
  );
  return data;
}
