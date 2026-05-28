export type TenantSummary = {
  user_id: string;
  full_name: string;
  phone: string;
  email?: string;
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
