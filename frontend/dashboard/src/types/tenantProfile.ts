import type { TenantSummary } from './tenant';

export type TenantProfileView = {
  userId: string;
  fullName: string;
  verified: boolean;
  aadhaarMasked: string;
  phone: string;
  email: string;
  profilePhotoUrl?: string | null;
  dob: string;
  gender: string;
  trustScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  fraudStatus: string | null;
  activeCaseCount: number;
  memberSince: string;
  currentProperty: string;
  currentRoom: string;
  currentPropertyType: string | null;
  currentPropertyLocation: string | null;
  checkInDate: string;
  checkoutStatus: string;
  stayStatus: string;
  verifications: { label: string; verified: boolean }[];
  registeredAt: string;
  trustUpdatedAt?: string;
  trustTrend?: { month: string; score: number }[];
  coTenantRating?: number;
  coTenantReviewCount?: number;
  feedback?: { label: string; score: number }[];
  recentReview?: { author: string; text: string };
  totalStays?: number;
  totalCheckins?: number;
  onTimePaymentsPct?: number;
  monthlyRent?: number;
  deposit?: number;
  paymentCycle?: string;
  previousStays?: number;
};

export function mapApiSummaryToProfile(
  tenant: TenantSummary & {
    dob?: string | null;
    gender?: string | null;
    checkin_date?: string | null;
    verification?: {
      aadhaar_verified: boolean;
      phone_verified: boolean;
      email_verified: boolean;
      document_verified: boolean;
    } | null;
  },
  aadhaarMasked = 'XXXX XXXX ****',
): TenantProfileView {
  const risk = tenant.fraud_risk_level;
  const verified = Boolean(
    tenant.verification?.aadhaar_verified && tenant.verification?.phone_verified,
  );
  return {
    userId: tenant.user_id,
    fullName: tenant.full_name,
    verified,
    aadhaarMasked,
    phone: tenant.phone,
    email: tenant.email ?? '—',
    profilePhotoUrl: tenant.profile_photo_url ?? null,
    dob: tenant.dob ? formatDate(tenant.dob) : '—',
    gender: tenant.gender ?? '—',
    trustScore: Number(tenant.trust_score),
    riskLevel: risk,
    fraudStatus: tenant.fraud_report_count > 0 ? 'UNDER_REVIEW' : null,
    activeCaseCount: tenant.fraud_report_count,
    memberSince: formatDate(tenant.created_at),
    currentProperty: tenant.current_accommodation?.property_name ?? (tenant.active_stay ? 'Active stay' : '—'),
    currentRoom: tenant.current_accommodation?.room_number
      ? `Room ${tenant.current_accommodation.room_number}`
      : tenant.current_room_id
        ? 'Assigned room'
        : '—',
    currentPropertyType: tenant.current_accommodation?.property_type_label ?? null,
    currentPropertyLocation: tenant.current_accommodation
      ? [tenant.current_accommodation.city, tenant.current_accommodation.state]
          .filter(Boolean)
          .join(', ') || null
      : null,
    checkInDate: tenant.current_accommodation?.checkin_at
      ? formatDate(tenant.current_accommodation.checkin_at)
      : tenant.checkin_date
        ? formatDate(tenant.checkin_date)
        : '—',
    checkoutStatus: tenant.checkout_stage ?? (tenant.active_stay ? 'Active' : 'None'),
    stayStatus: tenant.active_stay ? 'ACTIVE' : 'NONE',
    verifications: [
      { label: 'Aadhaar', verified: tenant.verification?.aadhaar_verified ?? false },
      { label: 'Phone', verified: tenant.verification?.phone_verified ?? false },
      { label: 'Email', verified: tenant.verification?.email_verified ?? false },
      { label: 'Documents', verified: tenant.verification?.document_verified ?? false },
    ],
    registeredAt: formatDate(tenant.created_at),
    trustUpdatedAt: formatDate(tenant.created_at),
    trustTrend: [],
  };
}

function formatDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
