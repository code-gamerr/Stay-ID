export type OwnerComplaint = {
  complaint_id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  category_id: string;
  property_id: string;
  property_name: string;
  room_number: string | null;
  tenant_name: string | null;
  tenant_phone: string | null;
  user_id: string | null;
  created_at: string;
};

export function complaintStatusTone(status: string): 'warn' | 'brand' | 'success' | 'neutral' {
  if (status === 'OPEN') return 'warn';
  if (status === 'RESOLVED') return 'success';
  if (status === 'CLOSED') return 'neutral';
  return 'brand';
}

export function formatComplaintStatus(status: string): string {
  return status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}
