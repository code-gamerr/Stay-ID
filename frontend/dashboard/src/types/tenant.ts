export type TenantSummary = {
  user_id: string;
  full_name: string;
  phone: string;
  email?: string;
  profile_photo_url?: string | null;
  dob?: string | null;
  gender?: string | null;
  fraud_risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  fraud_report_count: number;
  trust_score: number;
  active_stay: boolean;
  current_stay_id?: string;
  current_property_id?: string;
  current_room_id?: string;
  checkin_date?: string | null;
  checkout_stage?: string;
  current_accommodation?: {
    property_id: string;
    property_name: string;
    property_type: string;
    property_type_label: string;
    city: string;
    state: string;
    address: string;
    room_number: string | null;
    checkin_at: string | null;
    checkout_stage: string;
  } | null;
  verification?: {
    aadhaar_verified: boolean;
    phone_verified: boolean;
    email_verified: boolean;
    document_verified: boolean;
  } | null;
  created_at: string;
};

export type AadhaarSearchResult = {
  found: boolean;
  tenant: TenantSummary | null;
};
