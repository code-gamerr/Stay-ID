export type OwnerNavItem = {
  to: string;
  label: string;
  badge?: number;
  end?: boolean;
  planned?: boolean;
  /** Only visible to the primary owner (not sub-owners). */
  primaryOwnerOnly?: boolean;
  /** Override when NavLink prefix/end matching is not enough */
  isActive?: (pathname: string) => boolean;
};

/** List + individual tenant profiles (not register flows). */
export function isManageTenantsPath(pathname: string): boolean {
  if (pathname === '/owner/tenants') return true;
  if (!pathname.startsWith('/owner/tenants/')) return false;
  const rest = pathname.slice('/owner/tenants/'.length).split('/')[0];
  return rest !== 'register' && rest.length > 0;
}

export function isOwnerNavItemActive(item: OwnerNavItem, pathname: string): boolean {
  if (item.isActive) return item.isActive(pathname);
  if (item.end) {
    return pathname === item.to || pathname === `${item.to}/`;
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export type OwnerNavSection = {
  title?: string;
  /** Access module key for sub-owner filtering */
  accessKey?: string;
  /** Primary rail items (always shown first, denser). */
  primary?: boolean;
  items: OwnerNavItem[];
};

/**
 * Owner IA: primary destinations first, then secondary hubs.
 * Logout lives in the shell footer — not in nav.
 */
export const ownerNavSections: OwnerNavSection[] = [
  {
    primary: true,
    accessKey: 'dashboard',
    items: [{ to: '/owner', label: 'Dashboard', end: true }],
  },
  {
    primary: true,
    accessKey: 'tenants',
    items: [{ to: '/owner/tenants', label: 'Tenants', isActive: isManageTenantsPath }],
  },
  {
    primary: true,
    accessKey: 'tenants',
    items: [{ to: '/owner/check-in', label: 'Check-in' }],
  },
  {
    primary: true,
    accessKey: 'payments',
    items: [{ to: '/owner/payments', label: 'Payments' }],
  },
  {
    primary: true,
    accessKey: 'property',
    items: [{ to: '/owner/properties', label: 'Properties' }],
  },
  {
    title: 'Tenants & stays',
    accessKey: 'tenants',
    items: [
      { to: '/owner/tenants/register', label: 'Add / Register' },
      { to: '/owner/pending-checkins', label: 'Pending check-ins' },
      { to: '/owner/checkout', label: 'Check-out' },
    ],
  },
  {
    title: 'Property',
    accessKey: 'property',
    items: [
      { to: '/owner/rooms', label: 'Rooms' },
      { to: '/owner/beds', label: 'Bed allocation' },
      { to: '/owner/occupancy', label: 'Occupancy' },
      { to: '/owner/amenities', label: 'Amenities' },
    ],
  },
  {
    title: 'Billing',
    accessKey: 'payments',
    items: [
      { to: '/owner/payment-summary', label: 'Payment summary' },
      { to: '/owner/tokens-deposits', label: 'Tokens & deposits' },
      { to: '/owner/receipts', label: 'Receipts' },
    ],
  },
  {
    title: 'Operations',
    accessKey: 'operations',
    items: [
      { to: '/owner/complaints', label: 'Complaints' },
      { to: '/owner/maintenance', label: 'Maintenance' },
    ],
  },
  {
    title: 'Automation & Comms',
    accessKey: 'automation',
    items: [
      { to: '/owner/automation', label: 'Automation rules' },
      { to: '/owner/notifications', label: 'Notification center' },
      { to: '/owner/communication', label: 'Communication center' },
    ],
  },
  {
    title: 'History & Reports',
    accessKey: 'reports',
    items: [
      { to: '/owner/stay-history', label: 'Stay History' },
      { to: '/owner/reports', label: 'Reports & Analytics' },
      { to: '/owner/fraud-report', label: 'Fraud report' },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/owner/account/profile', label: 'Profile & settings', primaryOwnerOnly: true },
      { to: '/owner/account/security', label: 'Security', primaryOwnerOnly: true },
      { to: '/owner/account/sub-owners', label: 'Sub-owners', primaryOwnerOnly: true },
    ],
  },
];
