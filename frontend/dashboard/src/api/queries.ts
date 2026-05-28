import { api } from '../lib/api';
import type {
  AmenityCatalogRow,
  AdminDashboardStats,
  AdminDbBrowseResult,
  AdminDbTableMeta,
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

export async function fetchPropertyRooms(propertyId: string) {
  const { data } = await api.get<RoomRow[]>(`/properties/${propertyId}/rooms`);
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

export async function fetchPayments(propertyId?: string) {
  const { data } = await api.get<PaymentRow[]>('/payments', {
    params: propertyId ? { propertyId } : undefined,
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

export async function updatePayment(paymentId: string, body: { status?: string; paidAt?: string; reference?: string }) {
  const { data } = await api.patch<PaymentRow>(`/payments/${paymentId}`, body);
  return data;
}

export async function fetchFraudReports() {
  const { data } = await api.get<FraudReportRow[]>('/threat/fraud-reports');
  return data;
}

export async function fetchTenantSummary(userId: string) {
  const { data } = await api.get<TenantSummary>(`/identity/tenants/${userId}/summary`);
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
}) {
  const { data } = await api.patch('/owners/me/settings', body);
  return data;
}

export async function fetchAdminDbTables() {
  const { data } = await api.get<AdminDbTableMeta[]>('/admin/db/tables');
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
