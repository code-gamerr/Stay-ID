import { api } from '../lib/api';

export type TenantLoginResponse = {
  accessToken: string;
  refreshToken?: string;
  phone?: string;
  fullName?: string;
  identityUserId?: string | null;
  pinSet?: boolean;
  primaryRole?: string;
};

export type TenantDeviceVerificationResponse = {
  requiresDeviceVerification: true;
  verificationId: string;
  expiresAt: string;
  message: string;
};

export type TenantAuthResponse = TenantLoginResponse | TenantDeviceVerificationResponse;

export function isTenantDeviceVerificationResponse(
  data: TenantAuthResponse,
): data is TenantDeviceVerificationResponse {
  return 'requiresDeviceVerification' in data && data.requiresDeviceVerification === true;
}

export type DeviceVerificationStatus = {
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  expires_at: string;
};

export async function fetchDeviceVerificationStatus(verificationId: string) {
  const { data } = await api.get<DeviceVerificationStatus>(
    `/auth/device-verification/${verificationId}/status`,
  );
  return data;
}

export async function completeTenantDeviceVerificationLogin(body: {
  phone: string;
  pin?: string;
  verificationId: string;
}) {
  const { data } = await api.post<TenantLoginResponse>(
    '/auth/tenant/device-verification/complete-login',
    body,
  );
  return data;
}

export type TenantCurrentAccommodation = {
  property_name: string;
  room_number: string | null;
  city?: string | null;
  state?: string | null;
  address?: string | null;
  checkin_at?: string | null;
  property_type_label?: string | null;
};

export type TenantProfile = {
  user_id: string;
  full_name: string;
  phone: string;
  email?: string | null;
  dob?: string | null;
  gender?: string | null;
  father_name?: string | null;
  occupation?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  emergency_name?: string | null;
  emergency_phone?: string | null;
  profile_photo_url?: string | null;
  aadhaar_verified?: boolean;
  pan_verified?: boolean;
  police_verified?: boolean;
  address_verified?: boolean;
  active_stay?: boolean;
  current_accommodation?: TenantCurrentAccommodation | null;
};

export type TenantOwnerContact = {
  owner_id: string;
  full_name: string;
  business_name: string | null;
  phone: string | null;
  support_phone: string | null;
  email: string | null;
};

export type TenantMe = {
  auth_user_id: string;
  identity_user_id: string;
  phone: string | null;
  pin_set: boolean;
  profile: TenantProfile;
  billing_summary: {
    has_active_stay: boolean;
    active_stay: {
      property_name: string;
      room_number: string;
      status: string;
      stay_id?: string;
    } | null;
    current_balance: {
      total_pending: number;
      items: { reason: string; pending_amount: number }[];
    };
    next_month: { amount: number; due_date: string; period_label: string } | null;
    totals?: { total_paid: number; total_pending: number; payment_count: number };
  };
  deposit_summary?: {
    stay_id: string;
    property_name: string;
    amount_held: number;
    room_deposit_amount: number;
    deductions: number;
    refundable_estimate: number;
    status: string;
  } | null;
  owner_contact?: TenantOwnerContact | null;
  stay_history?: {
    total_stays: number;
    history: TenantStayHistoryItem[];
  };
};

export type TenantStayHistoryItem = {
  stay_id: string;
  property_id: string;
  property_name: string;
  property_type_label: string;
  city: string | null;
  state: string | null;
  address: string | null;
  room_number: string;
  status: string;
  checkin_at: string;
  checkout_completed_at: string | null;
};

export type TenantPaymentSummary = {
  has_active_stay?: boolean;
  active_stay?: { property_name: string; room_number: string; status: string } | null;
  current_balance: {
    total_pending: number;
    items: { payment_id: string; reason: string; pending_amount: number }[];
  };
  next_month?: { amount: number; due_date: string; period_label: string } | null;
  totals?: { total_paid: number; total_pending: number; payment_count: number };
  payment_history: {
    payment_id: string;
    stay_id?: string;
    reason: string;
    property_name?: string;
    total_amount: number;
    paid_amount: number;
    pending_amount: number;
    status: string;
    due_at?: string | null;
    recorded_at?: string;
  }[];
};

export async function requestTenantOtp(phone: string) {
  const { data } = await api.post<{ sent: boolean; dev_code?: string }>('/auth/tenant/otp/request', {
    phone,
  });
  return data;
}

export async function verifyTenantOtp(body: {
  phone: string;
  code: string;
  pin?: string;
  confirmPin?: string;
}) {
  const { data } = await api.post<TenantAuthResponse>('/auth/tenant/otp/verify', body);
  return data;
}

export async function tenantPinLogin(phone: string, pin: string) {
  const { data } = await api.post<TenantAuthResponse>('/auth/tenant/pin-login', { phone, pin });
  return data;
}

export async function setTenantPin(body: { pin: string; confirmPin: string }) {
  const { data } = await api.post<{ pinSet: boolean }>('/auth/tenant/pin', body);
  return data;
}

export async function exchangeCheckinAccess(token: string) {
  const { data } = await api.post<TenantLoginResponse>('/auth/tenant/checkin-access', { token });
  return data;
}

export async function acceptTenantInvite(body: { token: string; pin: string; confirmPin: string }) {
  const { data } = await api.post<TenantLoginResponse>('/auth/tenant/invite/accept', body);
  return data;
}

export async function tenantLogout() {
  try {
    await api.post('/auth/logout', {});
  } catch {
    // ignore — we clear the local session regardless
  }
}

export async function fetchTenantMe() {
  const { data } = await api.get<TenantMe>('/tenant/me');
  return data;
}

export async function updateTenantProfile(body: {
  emergencyName?: string;
  emergencyPhone?: string;
  email?: string;
}) {
  const { data } = await api.patch('/tenant/profile', body);
  return data;
}

export async function fetchTenantAccommodationHistory() {
  const { data } = await api.get<{ total_stays: number; history: TenantStayHistoryItem[] }>(
    '/tenant/accommodation-history',
  );
  return data;
}

export async function fetchTenantPayments() {
  const { data } = await api.get<TenantPaymentSummary>('/tenant/payments');
  return data;
}

export async function createTenantPaymentQr(paymentId: string) {
  const { data } = await api.post<{
    payment_id: string;
    amount_inr: number;
    qr_code_id: string;
    image_url: string | null;
    mock: boolean;
    payment_mode?: string;
  }>(`/tenant/payments/${paymentId}/pay-qr`);
  return data;
}

export type TenantPaymentCheckout = {
  payment_id: string;
  order_id: string;
  amount_paise: number;
  amount_inr: number;
  currency: string;
  payment_mode: 'mock' | 'razorpay';
  razorpay_key_id: string | null;
  description: string;
  prefill: {
    name?: string;
    email?: string;
    contact?: string;
  };
};

export async function createTenantPaymentCheckout(paymentId: string) {
  const { data } = await api.post<TenantPaymentCheckout>(`/tenant/payments/${paymentId}/checkout`);
  return data;
}

export async function verifyTenantPayment(
  paymentId: string,
  body: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  },
) {
  const { data } = await api.post<{
    payment_id: string;
    status: string;
    razorpay_payment_id?: string;
    already_paid?: boolean;
  }>(`/tenant/payments/${paymentId}/verify`, body);
  return data;
}

export async function fetchTenantPaymentStatus(paymentId: string) {
  const { data } = await api.get<{ status: string; paid: boolean; pending_amount: number }>(
    `/tenant/payments/${paymentId}/status`,
  );
  return data;
}

export async function confirmMockTenantPayment(paymentId: string) {
  const { data } = await api.post(`/tenant/payments/${paymentId}/mock-confirm`);
  return data;
}

export type TenantComplaint = {
  complaint_id: string;
  title: string;
  status: string;
  category: string;
  property_name: string;
  created_at: string;
  latest_update?: string | null;
  feedback_required?: boolean;
  feedback_submitted?: boolean;
  house_feedback?: { rating: number; comments: string; submitted_at: string } | null;
};

export async function fetchTenantComplaints() {
  const { data } = await api.get<TenantComplaint[]>('/tenant/complaints');
  return data;
}

export async function submitTenantComplaintFeedback(
  complaintId: string,
  body: { rating: number; comments: string; tags?: string[] },
) {
  const { data } = await api.post(`/tenant/complaints/${complaintId}/feedback`, body);
  return data;
}

export async function fetchComplaintCategories() {
  const { data } = await api.get<{ category_id: string; label: string }[]>(
    '/tenant/complaints/categories',
  );
  return data;
}

export async function createTenantComplaint(body: {
  categoryId: string;
  title: string;
  description: string;
}) {
  const { data } = await api.post('/tenant/complaints', body);
  return data;
}

export type TenantAnnouncement = {
  announcement_id: string;
  title: string;
  body: string;
  property_id: string | null;
  property_name: string | null;
  published_at: string;
};

export async function fetchTenantAnnouncements() {
  const { data } = await api.get<TenantAnnouncement[]>('/tenant/announcements');
  return data;
}

export type TenantNotification = {
  notification_id: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
  payload?: {
    type?: string;
    announcementId?: string;
    complaintId?: string;
    status?: string;
    paymentId?: string;
    stayId?: string;
    propertyName?: string;
  };
};

export async function fetchTenantNotifications() {
  const { data } = await api.get<TenantNotification[]>('/tenant/notifications');
  return data;
}

export async function markNotificationRead(notificationId: string) {
  await api.patch(`/tenant/notifications/${notificationId}/read`);
}

export async function requestTenantCheckout() {
  const { data } = await api.post<{
    stay_id: string;
    status: string;
    property_name: string;
    room_number: string;
  }>('/tenant/checkout-request');
  return data;
}

export type TenantMaintenance = {
  request_id: string;
  title: string;
  description: string;
  status: string;
  property_name: string;
  created_at: string;
};

export async function fetchTenantMaintenance() {
  const { data } = await api.get<TenantMaintenance[]>('/tenant/maintenance');
  return data;
}

export async function createTenantMaintenance(body: { title: string; description: string }) {
  const { data } = await api.post('/tenant/maintenance', body);
  return data;
}

export type TenantSupportCategory =
  | 'GENERAL'
  | 'REPORT_PG'
  | 'PAYMENT_DISPUTE'
  | 'DEPOSIT_DISPUTE'
  | 'APPEAL';

export type TenantSupportCase = {
  case_id: string;
  category: TenantSupportCategory;
  title: string;
  description: string;
  status: string;
  admin_notes?: string | null;
  created_at: string;
};

export async function fetchTenantSupportCases() {
  const { data } = await api.get<TenantSupportCase[]>('/tenant/support-cases');
  return data;
}

export async function createTenantSupportCase(body: {
  category: TenantSupportCategory;
  title: string;
  description: string;
  stayId?: string;
}) {
  const { data } = await api.post('/tenant/support-cases', body);
  return data;
}

export async function fetchTenantPaymentReceipt(paymentId: string) {
  const { data } = await api.get<{
    receipt_number: string;
    tenant_name: string;
    property_name: string;
    room_number: string;
    payment_type: string;
    paid_amount: number;
    total_amount: number;
    status: string;
    paid_at?: string | null;
    issued_at: string;
  }>(`/tenant/payments/${paymentId}/receipt`);
  return data;
}
