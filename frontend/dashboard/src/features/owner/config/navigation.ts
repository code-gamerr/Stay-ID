export type OwnerNavItem = {
  to: string;
  label: string;
  badge?: number;
  end?: boolean;
  planned?: boolean;
};

export type OwnerNavSection = {
  title?: string;
  items: OwnerNavItem[];
};

export const ownerNavSections: OwnerNavSection[] = [
  {
    items: [{ to: '/owner', label: 'Dashboard', end: true }],
  },
  {
    title: 'Tenant Management',
    items: [
      { to: '/owner/tenants/register', label: 'Add / Register Tenant' },
      { to: '/owner/tenants', label: 'Manage Tenants', end: true },
      { to: '/owner/pending-checkins', label: 'Pending Check-ins' },
      { to: '/owner/check-in', label: 'Check-in' },
      { to: '/owner/checkout', label: 'Check-out' },
    ],
  },
  {
    title: 'Property Management',
    items: [
      { to: '/owner/properties', label: 'My Properties' },
      { to: '/owner/rooms', label: 'Rooms' },
      { to: '/owner/beds', label: 'Bed allocation' },
      { to: '/owner/occupancy', label: 'Occupancy' },
      { to: '/owner/amenities', label: 'Amenities' },
    ],
  },
  {
    title: 'Payments & Billing',
    items: [
      { to: '/owner/payments', label: 'Payments' },
      { to: '/owner/tokens-deposits', label: 'Tokens & deposits' },
      { to: '/owner/receipts', label: 'Receipts', planned: true },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/owner/complaints', label: 'Complaints' },
      { to: '/owner/maintenance', label: 'Maintenance' },
    ],
  },
  {
    title: 'Automation & Comms',
    items: [
      { to: '/owner/automation', label: 'Automation rules' },
      { to: '/owner/notifications', label: 'Notification center' },
      { to: '/owner/communication', label: 'Communication center' },
    ],
  },
  {
    title: 'History & Reports',
    items: [
      { to: '/owner/stay-history', label: 'Stay History' },
      { to: '/owner/reports', label: 'Reports & Analytics' },
      { to: '/owner/fraud-report', label: 'Fraud report' },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/owner/account/profile', label: 'Profile' },
      { to: '/owner/account/settings', label: 'Settings' },
      { to: '/login?logout=1', label: 'Logout' },
    ],
  },
];
