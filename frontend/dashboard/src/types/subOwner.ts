export type SubOwnerNavModule = {
  key: string;
  label: string;
  description: string;
};

export const SUB_OWNER_NAV_MODULES: SubOwnerNavModule[] = [
  { key: 'dashboard', label: 'Dashboard', description: 'Overview stats and quick actions' },
  { key: 'tenants', label: 'Tenant management', description: 'Register tenants, check-in, check-out' },
  { key: 'property', label: 'Property management', description: 'Properties, rooms, beds, occupancy' },
  { key: 'payments', label: 'Payments & billing', description: 'Payments, summaries, deposits' },
  { key: 'operations', label: 'Operations', description: 'Complaints and maintenance' },
  { key: 'automation', label: 'Automation & comms', description: 'Rules, notifications, messaging' },
  { key: 'reports', label: 'History & reports', description: 'Stay history, analytics, fraud' },
];

export type SubOwnerRow = {
  sub_owner_id: string;
  full_name: string;
  email: string | null;
  nav_keys: string[];
  property_ids: string[];
  is_active: boolean;
  created_at: string;
};

export type CreateSubOwnerResult = SubOwnerRow & {
  temporary_password?: string;
};
