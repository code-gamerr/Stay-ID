import type { OwnerNavSection } from '../features/owner/config/navigation';

/** Paths only primary owners may open (not delegable). */
const PRIMARY_OWNER_ONLY_PREFIXES = [
  '/owner/account/sub-owners',
  '/owner/account/profile',
  '/owner/account/security',
];

export function filterOwnerNavSections(
  sections: OwnerNavSection[],
  navAccess: string[] | undefined,
  isSubOwner: boolean,
): OwnerNavSection[] {
  if (!isSubOwner) return sections;

  const allowed = new Set(navAccess ?? []);
  return sections
    .filter((section) => !section.accessKey || allowed.has(section.accessKey))
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.primaryOwnerOnly),
    }))
    .filter((section) => section.items.length > 0);
}

export function isOwnerPathAllowed(
  pathname: string,
  navAccess: string[] | undefined,
  isSubOwner: boolean,
): boolean {
  if (!isSubOwner) return true;
  if (pathname === '/owner' || pathname === '/owner/') return navAccess?.includes('dashboard') ?? false;

  for (const prefix of PRIMARY_OWNER_ONLY_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return false;
  }

  const allowed = new Set(navAccess ?? []);
  for (const section of [
    { key: 'dashboard', prefixes: ['/owner'] },
    { key: 'tenants', prefixes: ['/owner/tenants', '/owner/pending-checkins', '/owner/check-in', '/owner/checkout'] },
    {
      key: 'property',
      prefixes: ['/owner/properties', '/owner/rooms', '/owner/beds', '/owner/occupancy', '/owner/amenities'],
    },
    {
      key: 'payments',
      prefixes: ['/owner/payments', '/owner/payment-summary', '/owner/tokens-deposits', '/owner/receipts'],
    },
    { key: 'operations', prefixes: ['/owner/complaints', '/owner/maintenance'] },
    {
      key: 'automation',
      prefixes: ['/owner/automation', '/owner/notifications', '/owner/communication'],
    },
    {
      key: 'reports',
      prefixes: ['/owner/stay-history', '/owner/reports', '/owner/fraud-report'],
    },
  ]) {
    if (!allowed.has(section.key)) continue;
    for (const prefix of section.prefixes) {
      if (prefix === '/owner') {
        if (pathname === '/owner' || pathname === '/owner/') return true;
        continue;
      }
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return true;
    }
  }

  return false;
}

export function firstAllowedOwnerPath(navAccess: string[] | undefined): string {
  if (navAccess?.includes('dashboard')) return '/owner';
  if (navAccess?.includes('tenants')) return '/owner/tenants';
  if (navAccess?.includes('property')) return '/owner/properties';
  if (navAccess?.includes('payments')) return '/owner/payments';
  if (navAccess?.includes('operations')) return '/owner/complaints';
  if (navAccess?.includes('automation')) return '/owner/automation';
  if (navAccess?.includes('reports')) return '/owner/stay-history';
  return '/login?logout=1';
}
