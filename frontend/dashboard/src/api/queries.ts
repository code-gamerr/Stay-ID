import { api } from '../lib/api';
import type {
  AmenityCatalogRow,
  AdminDashboardStats,
  AdminDbBrowseResult,
  AdminDbTableMeta,
  AdminRiskMonitoring,
  AdminThreatMonitoring,
  AuthMe,
  FraudReportRow,
  OwnerDashboardStats,
  OwnerProfile,
  OwnerReportData,
  PaymentRow,
  PropertyRow,
  PropertyAmenityRow,
  RoomRow,
  StayDetail,
  StayRow,
} from '../types/api';
import type { AadhaarSearchResult, TenantSummary } from '../types/tenant';
import type {
  PatchVerificationBody,
  VerificationQueueItem,
} from '../types/adminVerification';

export async function fetchAuthMe() {
  const { data } = await api.get<AuthMe>('/auth/me');
  return data;
}

export async function fetchOwnerDashboard(propertyId?: string) {
  const { data } = await api.get<OwnerDashboardStats>('/dashboard/owner', {
    params: propertyId ? { propertyId } : undefined,
  });
  return data;
}

export async function fetchAdminDashboard() {
  const { data } = await api.get<AdminDashboardStats>('/dashboard/admin');
  return data;
}

export async function fetchAdminRiskMonitoring() {
  const { data } = await api.get<AdminRiskMonitoring>('/dashboard/admin/risk');
  return data;
}

export async function fetchAdminThreatMonitoring() {
  const { data } = await api.get<AdminThreatMonitoring>('/dashboard/admin/threat');
  return data;
}

export type AdminAnalytics = {
  total_users?: number;
  total_properties?: number;
  open_fraud_cases?: number;
  high_risk_users?: number;
  total_pending_inr?: number;
  total_collected_inr?: number;
  pending_approval_properties?: number;
  generated_at?: string;
};

export async function fetchAdminAnalytics() {
  const { data } = await api.get<AdminAnalytics>('/dashboard/admin/analytics');
  return data;
}

export type DeviceVerificationStatus = {
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  expires_at: string;
};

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

export function ownerNotificationHref(notification: OwnerNotification): string {
  const type = notification.payload?.type;
  const trigger = notification.payload?.trigger;
  if (type === 'tenant_device_verification') return '/owner/account/security';
  if (trigger === 'CHECKIN' || trigger === 'CHECKOUT') return '/owner/pending-checkins';
  if (trigger === 'RENT_DUE_BEFORE' || trigger === 'RENT_DUE_AFTER' || trigger === 'PAYMENT_CONFIRMED') {
    return '/owner/payments';
  }
  if (trigger === 'COMPLAINT_UPDATE' || notification.payload?.complaintId) return '/owner/complaints';
  return '/owner/notifications';
}

export async function transferStay(stayId: string, body: { roomId: string; bedId?: string }) {
  const { data } = await api.post<{
    stay_id: string;
    room_number: string;
    billing_changes?: {
      old_monthly_rent: number;
      new_monthly_rent: number;
      old_deposit: number;
      new_deposit: number;
      deposit_top_up_created: boolean;
      deposit_top_up_amount: number;
    };
  }>(`/stays/${stayId}/transfer`, body);
  return data;
}

export async function fetchTransferBillingPreview(stayId: string, roomId: string) {
  const { data } = await api.get<{
    current_room: string;
    target_room: string;
    old_monthly_rent: number;
    new_monthly_rent: number;
    rent_difference: number;
    old_deposit: number;
    new_deposit: number;
    deposit_difference: number;
    deposit_top_up_due: number;
  }>(`/stays/${stayId}/transfer/preview`, { params: { roomId } });
  return data;
}

export type SubscriptionPlanRow = {
  planKey: string;
  displayName: string;
  monthlyInr: number;
  annualDiscountPercent: number;
  maxProperties: number | null;
  maxBeds: number | null;
  description: string | null;
  isActive: boolean;
};

export async function fetchAdminSubscriptionPlans() {
  const { data } = await api.get<SubscriptionPlanRow[]>('/admin/subscription-plans');
  return data;
}

export async function updateAdminSubscriptionPlan(
  planKey: string,
  body: Partial<{
    displayName: string;
    monthlyInr: number;
    annualDiscountPercent: number;
    maxProperties: number;
    maxBeds: number;
    description: string;
    isActive: boolean;
  }>,
) {
  const { data } = await api.patch<SubscriptionPlanRow>(`/admin/subscription-plans/${planKey}`, body);
  return data;
}

export async function createProperty(body: {
  propertyName: string;
  propertyType: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}) {
  const { data } = await api.post('/properties', body);
  return data;
}

export async function fetchProperties() {
  const { data } = await api.get<
    {
      propertyId: string;
      propertyName: string;
      propertyType: string;
      address: string;
      city: string;
      state: string;
      pincode: string;
      totalRooms: number;
      rooms: unknown[];
    }[]
  >('/properties');
  return data.map(
    (p): PropertyRow => ({
      propertyId: p.propertyId,
      propertyName: p.propertyName,
      propertyType: p.propertyType,
      address: p.address,
      city: p.city,
      state: p.state,
      pincode: p.pincode,
      totalRooms: p.totalRooms,
      roomCount: p.rooms?.length ?? 0,
    }),
  );
}

export async function fetchPropertyRooms(propertyId: string, checkinUserId?: string) {
  const { data } = await api.get<RoomRow[]>(`/properties/${propertyId}/rooms`, {
    params: checkinUserId ? { checkinUserId } : undefined,
  });
  return data;
}

export async function fetchPropertyOccupancy(propertyId: string) {
  const { data } = await api.get<{
    roomCount: number;
    totalCapacity: number;
    activeOccupants: number;
    availableBeds: number;
  }>(`/properties/${propertyId}/occupancy-summary`);
  return data;
}

export async function fetchStays(params?: {
  propertyId?: string;
  status?: string;
  userId?: string;
}) {
  const { data } = await api.get<StayRow[]>('/stays', { params });
  return data;
}

export async function fetchStayDetail(stayId: string) {
  const { data } = await api.get<StayDetail>(`/stays/${stayId}`);
  return data;
}

export async function fetchCheckoutSettlement(
  stayId: string,
  params: { checkout_at: string; deposit_deductions?: number },
) {
  const { data } = await api.get<import('../types/checkoutSettlement').CheckoutSettlement>(
    `/stays/${stayId}/checkout/settlement`,
    { params },
  );
  return data;
}

export async function completeCheckout(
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

export async function submitOwnerStayFeedback(
  stayId: string,
  body: { rating: number; comments: string; tags?: string[] },
) {
  const { data } = await api.post<{
    stay_id: string;
    rating: number;
    comments: string;
    tags: string[];
    created_at: string;
  }>(`/stays/${stayId}/owner-feedback`, body);
  return data;
}

export async function fetchPayments(params?: {
  propertyId?: string;
  paidStatus?: 'paid' | 'unpaid' | 'partial' | 'overdue';
}) {
  const { data } = await api.get<PaymentRow[]>('/payments', {
    params: {
      ...(params?.propertyId ? { propertyId: params.propertyId } : {}),
      ...(params?.paidStatus ? { paidStatus: params.paidStatus } : {}),
    },
  });
  return data;
}

export async function createPayment(body: {
  stayId: string;
  amount: number;
  paymentType: string;
  status?: string;
  dueAt?: string;
  reference?: string;
}) {
  const { data } = await api.post<PaymentRow>('/payments', body);
  return data;
}

export async function updatePayment(
  paymentId: string,
  body: { status?: string; amountReceived?: number; paidAt?: string; reference?: string },
) {
  const { data } = await api.patch<PaymentRow>(`/payments/${paymentId}`, body);
  return data;
}

export async function fetchFraudReports() {
  const { data } = await api.get<FraudReportRow[]>('/threat/fraud-reports');
  return data;
}

export async function fetchVerificationQueue() {
  const { data } = await api.get<VerificationQueueItem[]>('/admin/verifications');
  return data;
}

export async function patchTenantVerification(userId: string, body: PatchVerificationBody) {
  const { data } = await api.patch<VerificationQueueItem>(
    `/admin/verifications/${userId}`,
    body,
  );
  return data;
}

export type CheckinPaymentConfig = {
  payment_mode: 'mock' | 'razorpay';
  razorpay_key_id: string | null;
  razorpay_configured: boolean;
};

export type CheckinQrSession = {
  stay_id: string;
  status: string;
  subtotal_inr?: number;
  total_inr: number;
  zero_amount?: boolean;
  activated?: boolean;
  adjustment?: {
    type: 'DISCOUNT' | 'SURCHARGE';
    percent?: number;
    amount_inr: number;
    reason: string;
  } | null;
  breakdown: {
    payment_type: string;
    label: string;
    amount: number;
    is_deduction?: boolean;
  }[];
  qr_code_id: string | null;
  image_url: string | null;
  payment_mode: 'mock' | 'razorpay';
  razorpay_key_id: string | null;
  mock: boolean;
};

export type CheckinPaymentStatus = {
  stay_id: string;
  stay_status: string;
  qr_code_id: string;
  image_url: string | null;
  total_inr: number;
  amount_received_paise: number;
  payments_count: number;
  paid: boolean;
  qr_status: string;
  mock: boolean;
};

export async function fetchCheckinPaymentConfig() {
  const { data } = await api.get<CheckinPaymentConfig>('/stays/checkin/payment-config');
  return data;
}

export async function createCheckinPaymentQr(body: {
  userId: string;
  propertyId: string;
  roomId: string;
  bedId?: string;
  monthlyRent?: number;
  breakdown: { paymentType: string; label?: string; amount: number }[];
  adjustment?: {
    type: 'DISCOUNT' | 'SURCHARGE';
    percent?: number;
    amount?: number;
    reason: string;
  };
  notes?: string;
}) {
  const { data } = await api.post<CheckinQrSession>('/stays/checkin/payment-qr', body);
  return data;
}

export async function fetchCheckinPaymentStatus(stayId: string) {
  const { data } = await api.get<CheckinPaymentStatus>(`/stays/${stayId}/checkin/payment-status`);
  return data;
}

export async function activateCheckin(stayId: string, manual = false) {
  const { data } = await api.post<{ stay_id: string; status: string; user_id: string }>(
    `/stays/${stayId}/checkin/activate`,
    { manual },
  );
  return data;
}

export async function cancelCheckinPayment(stayId: string) {
  const { data } = await api.post<{ cancelled: boolean; stay_id: string }>(
    `/stays/${stayId}/checkin/cancel`,
  );
  return data;
}

export async function fetchTenantSummary(userId: string) {
  const { data } = await api.get<TenantSummary>(`/identity/tenants/${userId}/summary`);
  return data;
}

export async function createTenantAppInvite(identityUserId: string) {
  const { data } = await api.post<{
    tenant_name: string;
    phone: string;
    pin: string;
    login_url: string;
    qr_data: string;
    expires_at: string;
  }>(`/tenant/invites/${identityUserId}`);
  return data;
}

export async function fetchTenantAccommodationHistory(userId: string) {
  const { data } = await api.get<import('../types/accommodation').TenantAccommodationHistory>(
    `/identity/tenants/${userId}/accommodation-history`,
  );
  return data;
}

export async function fetchTenantPaymentSummary(userId: string) {
  const { data } = await api.get<import('../types/tenantBilling').TenantPaymentSummary>(
    `/identity/tenants/${userId}/payment-summary`,
  );
  return data;
}

export type OwnerAccount = {
  owner_id: string;
  full_name: string;
  phone: string;
  email: string;
  business_name: string | null;
  is_verified: boolean;
  is_active: boolean;
  property_count: number;
  created_at: string;
};

export type CreateOwnerResult = OwnerAccount & {
  login_email: string;
  temporary_password: string;
};

export async function fetchAdminOwners() {
  const { data } = await api.get<OwnerAccount[]>('/admin/owners');
  return data;
}

export async function createOwnerAccount(body: {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  businessName?: string;
  gstNumber?: string;
}) {
  const { data } = await api.post<CreateOwnerResult>('/admin/owners', body);
  return data;
}

export async function updateOwnerAccount(
  ownerId: string,
  body: { fullName?: string; businessName?: string; isActive?: boolean; password?: string },
) {
  const { data } = await api.patch<OwnerAccount>(`/admin/owners/${ownerId}`, body);
  return data;
}

export async function fetchOwnerSubOwnerModules() {
  const { data } = await api.get<{ key: string; label: string; description: string }[]>(
    '/owners/me/sub-owners/access-modules',
  );
  return data;
}

export async function fetchOwnerSubOwners() {
  const { data } = await api.get<import('../types/subOwner').SubOwnerRow[]>('/owners/me/sub-owners');
  return data;
}

export async function createOwnerSubOwner(body: {
  fullName: string;
  email: string;
  password: string;
  navKeys: string[];
  propertyIds?: string[];
}) {
  const { data } = await api.post<import('../types/subOwner').CreateSubOwnerResult>(
    '/owners/me/sub-owners',
    body,
  );
  return data;
}

export async function updateOwnerSubOwner(
  subOwnerId: string,
  body: { fullName?: string; password?: string; navKeys?: string[]; propertyIds?: string[]; isActive?: boolean },
) {
  const { data } = await api.patch<import('../types/subOwner').SubOwnerRow>(
    `/owners/me/sub-owners/${subOwnerId}`,
    body,
  );
  return data;
}

export async function fetchAdminProperties() {
  const { data } = await api.get<
    {
      property_id: string;
      property_name: string;
      property_type: string;
      city: string;
      state: string;
      is_active: boolean;
      approval_status: 'PENDING' | 'APPROVED' | 'REJECTED';
      owner_id: string;
      owner_name: string;
      owner_email: string | null;
      room_count: number;
      stay_count: number;
    }[]
  >('/admin/properties');
  return data;
}

export async function updateAdminProperty(
  propertyId: string,
  body: { isActive?: boolean; approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' },
) {
  const { data } = await api.patch(`/admin/properties/${propertyId}`, body);
  return data;
}

export async function fetchAdminSubOwnerModules(ownerId: string) {
  const { data } = await api.get<{ key: string; label: string; description: string }[]>(
    `/admin/owners/${ownerId}/sub-owners/access-modules`,
  );
  return data;
}

export async function fetchAdminSubOwners(ownerId: string) {
  const { data } = await api.get<import('../types/subOwner').SubOwnerRow[]>(
    `/admin/owners/${ownerId}/sub-owners`,
  );
  return data;
}

export async function createAdminSubOwner(
  ownerId: string,
  body: { fullName: string; email: string; password: string; navKeys: string[]; propertyIds?: string[] },
) {
  const { data } = await api.post<import('../types/subOwner').CreateSubOwnerResult>(
    `/admin/owners/${ownerId}/sub-owners`,
    body,
  );
  return data;
}

export async function updateAdminSubOwner(
  ownerId: string,
  subOwnerId: string,
  body: { fullName?: string; password?: string; navKeys?: string[]; propertyIds?: string[]; isActive?: boolean },
) {
  const { data } = await api.patch<import('../types/subOwner').SubOwnerRow>(
    `/admin/owners/${ownerId}/sub-owners/${subOwnerId}`,
    body,
  );
  return data;
}

export async function searchAadhaar(aadhaar: string) {
  const { data } = await api.post<AadhaarSearchResult>('/identity/aadhaar-search', { aadhaar });
  return data;
}

export async function updateTenant(
  userId: string,
  body: Record<string, string | number | undefined | null>,
) {
  const { data } = await api.patch(`/identity/tenants/${userId}`, body);
  return data;
}

export async function updateProperty(
  propertyId: string,
  body: Partial<{
    propertyName: string;
    propertyType: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  }>,
) {
  const { data } = await api.patch(`/properties/${propertyId}`, body);
  return data;
}

export async function updateRoom(
  propertyId: string,
  roomId: string,
  body: Partial<{
    roomNumber: string;
    floor: string;
    capacity: number;
    monthlyRent: number;
    depositAmount: number;
    status: string;
  }>,
) {
  const { data } = await api.patch(`/properties/${propertyId}/rooms/${roomId}`, body);
  return data;
}

export async function archiveRoom(propertyId: string, roomId: string) {
  const { data } = await api.delete(`/properties/${propertyId}/rooms/${roomId}`);
  return data;
}

export async function fetchAmenitiesCatalog() {
  const { data } = await api.get<AmenityCatalogRow[]>('/properties/amenities/catalog');
  return data;
}

export async function fetchPropertyAmenities(propertyId: string) {
  const { data } = await api.get<PropertyAmenityRow[]>(`/properties/${propertyId}/amenities`);
  return data;
}

export async function upsertPropertyAmenities(
  propertyId: string,
  amenities: Array<{ amenityId: string; isAvailable: boolean; isPaid?: boolean; notes?: string }>,
) {
  const { data } = await api.patch<PropertyAmenityRow[]>(`/properties/${propertyId}/amenities`, { amenities });
  return data;
}

export async function fetchOwnerReports(params?: { propertyId?: string; from?: string; to?: string }) {
  const { data } = await api.get<OwnerReportData>('/dashboard/owner/reports', { params });
  return data;
}

export async function fetchOwnerPaymentSummary(params?: {
  propertyId?: string;
  balance?: 'with_due' | 'paid_up';
}) {
  const { data } = await api.get<import('../types/ownerPaymentSummary').OwnerPaymentSummaryReport>(
    '/dashboard/owner/payment-summary',
    {
      params: {
        ...(params?.propertyId ? { propertyId: params.propertyId } : {}),
        ...(params?.balance ? { balance: params.balance } : {}),
      },
    },
  );
  return data;
}

export async function fetchAdminPaymentSummary(params?: {
  ownerId?: string;
  propertyId?: string;
  balance?: 'with_due' | 'paid_up';
}) {
  const { data } = await api.get<import('../types/ownerPaymentSummary').OwnerPaymentSummaryReport>(
    '/dashboard/admin/payment-summary',
    {
      params: {
        ...(params?.ownerId ? { ownerId: params.ownerId } : {}),
        ...(params?.propertyId ? { propertyId: params.propertyId } : {}),
        ...(params?.balance ? { balance: params.balance } : {}),
      },
    },
  );
  return data;
}

export async function fetchOwnerProfile() {
  const { data } = await api.get<OwnerProfile>('/owners/me/profile');
  return data;
}

export async function updateOwnerProfile(body: Record<string, string | undefined>) {
  const { data } = await api.patch<OwnerProfile>('/owners/me/profile', body);
  return data;
}

export async function updateOwnerSettings(body: {
  notifyCheckin?: boolean;
  notifyCheckout?: boolean;
  notifyPaymentOverdue?: boolean;
  notifyFraud?: boolean;
  timezone?: string;
  locale?: string;
  rentSettlementCutoffDay?: number;
  lateFeePercent?: number;
  lateFeeFixed?: number;
}) {
  const { data } = await api.patch('/owners/me/settings', body);
  return data;
}

export async function fetchAdminDbTables() {
  const { data } = await api.get<AdminDbTableMeta[]>('/admin/db/tables');
  return data;
}

export async function fetchAdminPropertyHouseFeedback() {
  const { data } = await api.get<
    {
      feedback_id: string;
      complaint_id: string;
      complaint_title: string;
      complaint_status: string;
      property_name: string;
      property_city: string | null;
      tenant_name: string | null;
      tenant_phone: string | null;
      owner_name: string | null;
      rating: number;
      comments: string;
      tags: string[];
      created_at: string;
    }[]
  >('/admin/moderation/property-house-feedback');
  return data;
}

export async function fetchAdminPropertyCheckoutFeedback() {
  const { data } = await api.get<
    {
      feedback_id: string;
      stay_id: string;
      property_id: string;
      property_name: string;
      property_city: string | null;
      room_number: string | null;
      tenant_name: string | null;
      tenant_phone: string | null;
      owner_name: string | null;
      overall_rating: number;
      cleanliness_rating: number;
      management_rating: number;
      would_recommend_rating: number;
      comments: string | null;
      checkin_at: string;
      checkout_completed_at: string | null;
      created_at: string;
    }[]
  >('/admin/moderation/property-checkout-feedback');
  return data;
}

export async function fetchAdminOwnerQuality() {
  const { data } = await api.get<
    {
      owner_id: string;
      owner_name: string;
      city: string | null;
      checkout_feedback_count: number;
      checkout_avg_overall: number | null;
      house_feedback_count: number;
      house_avg_rating: number | null;
      open_complaints: number;
      resolved_complaints: number;
      quality_score: number | null;
    }[]
  >('/admin/moderation/owner-quality');
  return data;
}

export async function fetchAdminSupportCases(status?: string) {
  const { data } = await api.get<
    {
      case_id: string;
      category: string;
      title: string;
      description: string;
      status: string;
      admin_notes: string | null;
      tenant_name: string | null;
      tenant_phone: string | null;
      owner_name: string | null;
      property_name: string | null;
      created_at: string;
    }[]
  >('/admin/support-cases', { params: status ? { status } : undefined });
  return data;
}

export async function updateAdminSupportCase(
  caseId: string,
  body: { status?: string; adminNotes?: string },
) {
  const { data } = await api.patch(`/admin/support-cases/${caseId}`, body);
  return data;
}

export async function fetchAdminDbTable(
  tableKey: string,
  params?: { search?: string; page?: number; limit?: number },
) {
  const { data } = await api.get<AdminDbBrowseResult>(`/admin/db/${tableKey}`, {
    params,
  });
  return data;
}

export async function fetchComplaintCategories() {
  const { data } = await api.get<{ categoryId: string; key: string; label: string }[]>(
    '/operations/complaint-categories',
  );
  return data;
}

export async function fetchComplaints(propertyId?: string) {
  const { data } = await api.get('/operations/complaints', { params: { propertyId } });
  return data;
}

export async function fetchOpenComplaintsCount() {
  const { data } = await api.get<{ count: number }>('/operations/complaints/open-count');
  return data;
}

export async function createComplaint(body: {
  propertyId: string;
  categoryId: string;
  title: string;
  description: string;
  roomId?: string;
  userId?: string;
}) {
  const { data } = await api.post('/operations/complaints', body);
  return data;
}

export async function updateComplaintStatus(complaintId: string, body: { status: string; message?: string }) {
  const { data } = await api.patch(`/operations/complaints/${complaintId}/status`, body);
  return data;
}

export async function fetchMaintenance(propertyId?: string) {
  const { data } = await api.get('/operations/maintenance', { params: { propertyId } });
  return data;
}

export async function createMaintenance(body: {
  propertyId: string;
  title: string;
  description: string;
  roomId?: string;
}) {
  const { data } = await api.post('/operations/maintenance', body);
  return data;
}

export async function fetchRoomBeds(propertyId: string, roomId: string) {
  const { data } = await api.get<
    { bedId: string; bedLabel: string; status: string; roomId: string }[]
  >(`/properties/${propertyId}/rooms/${roomId}/beds`);
  return data;
}

export async function createBed(propertyId: string, roomId: string, bedLabel: string) {
  const { data } = await api.post(`/properties/${propertyId}/rooms/${roomId}/beds`, { bedLabel });
  return data;
}

export async function updateBedStatus(propertyId: string, roomId: string, bedId: string, status: string) {
  const { data } = await api.patch(`/properties/${propertyId}/rooms/${roomId}/beds/${bedId}`, { status });
  return data;
}

export async function deleteBed(propertyId: string, roomId: string, bedId: string) {
  const { data } = await api.delete(`/properties/${propertyId}/rooms/${roomId}/beds/${bedId}`);
  return data;
}

export async function deleteProperty(propertyId: string) {
  const { data } = await api.delete(`/properties/${propertyId}`);
  return data;
}

export async function createRoom(propertyId: string, body: {
  roomNumber: string;
  floor?: string;
  capacity: number;
  monthlyRent: number;
  depositAmount: number;
}) {
  const { data } = await api.post(`/properties/${propertyId}/rooms`, body);
  return data;
}

export async function fetchRoomsDetailed(propertyId: string) {
  const { data } = await api.get<{
    roomId: string;
    roomNumber: string;
    floor: string | null;
    capacity: number;
    monthlyRent: number;
    depositAmount: number;
    status: string;
    bedCount: number;
    beds: { bedId: string; bedLabel: string; status: string }[];
    occupants: { stayId: string; userId: string; fullName: string; phone: string; checkinAt: string; status: string }[];
    occupiedCount: number;
  }[]>(`/properties/${propertyId}/rooms-detailed`);
  return data;
}

export async function fetchOccupancyDetail(propertyId: string) {
  const { data } = await api.get<{
    propertyId: string;
    totalRooms: number;
    totalCapacity: number;
    totalOccupied: number;
    totalAvailable: number;
    overallOccupancyPct: number;
    rooms: {
      roomId: string;
      roomNumber: string;
      floor: string | null;
      capacity: number;
      occupiedCount: number;
      availableCount: number;
      occupancyPct: number;
      beds: { bedId: string; bedLabel: string; status: string }[];
      tenants: { userId: string; fullName: string; phone: string; stayId: string; checkinAt: string }[];
    }[];
  }>(`/properties/${propertyId}/occupancy-detail`);
  return data;
}

export async function fetchTokens() {
  const { data } = await api.get('/billing/tokens');
  return data;
}

export async function fetchRefunds() {
  const { data } = await api.get('/billing/refunds');
  return data;
}

export async function fetchAutomationRules() {
  const { data } = await api.get('/automation/rules');
  return data;
}

export async function fetchScheduledNotifications() {
  const { data } = await api.get('/automation/scheduled');
  return data;
}

export async function fetchAnnouncements() {
  const { data } = await api.get('/communication/announcements');
  return data;
}

export async function createAnnouncement(body: { title: string; body: string; propertyId?: string }) {
  const { data } = await api.post('/communication/announcements', body);
  return data;
}

export async function fetchAuditLogs() {
  const { data } = await api.get('/audit/logs');
  return data;
}

export function formatRelativeTime(iso: string) {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}
