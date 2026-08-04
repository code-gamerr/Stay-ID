export type AccommodationRecord = {
  stay_id: string;
  property_id: string;
  property_name: string;
  property_type: string;
  property_type_label: string;
  city: string;
  state: string;
  address: string;
  room_number: string;
  status: string;
  checkin_at: string;
  checkout_completed_at: string | null;
  is_your_property: boolean;
  owner_feedback: {
    rating: number;
    comments: string;
    tags: string[];
    created_at: string;
  } | null;
  feedback_required: boolean;
};

export type TenantAccommodationHistory = {
  user_id: string;
  full_name: string;
  total_stays: number;
  history: AccommodationRecord[];
};

export type CurrentAccommodation = {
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
};
