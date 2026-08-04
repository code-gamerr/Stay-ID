export type TenantApplicationData = {
  father_name: string | null;
  dob: string | null;
  age: number | null;
  gender: string | null;
  occupation: string | null;
  aadhaar: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  emergency_name: string | null;
  emergency_phone: string | null;
};

export type VerificationQueueItem = {
  user_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  profile_photo_url: string | null;
  created_at: string;
  application: TenantApplicationData;
  verification: {
    aadhaar_verified: boolean;
    phone_verified: boolean;
    email_verified: boolean;
    document_verified: boolean;
    verified_at: string | null;
  };
  pending_items: ('aadhaar' | 'phone' | 'email' | 'documents')[];
  documents: {
    document_id: string;
    document_type: string;
    storage_url: string;
    mime_type: string | null;
    created_at: string;
  }[];
};

export type PatchVerificationBody = {
  aadhaarVerified?: boolean;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  documentVerified?: boolean;
};
