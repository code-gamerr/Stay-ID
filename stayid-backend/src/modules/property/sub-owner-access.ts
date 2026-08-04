export type SubOwnerNavModule = {
  key: string;
  label: string;
  description: string;
  permissionKeys: string[];
};

/** Nav modules the primary owner can grant to a sub-owner. */
export const SUB_OWNER_NAV_MODULES: SubOwnerNavModule[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    description: 'Overview stats and quick actions',
    permissionKeys: ['identity:read'],
  },
  {
    key: 'tenants',
    label: 'Tenant management',
    description: 'Register tenants, check-in, check-out, pending stays',
    permissionKeys: ['identity:read', 'identity:write', 'stay:checkin', 'stay:checkout'],
  },
  {
    key: 'property',
    label: 'Property management',
    description: 'Properties, rooms, beds, occupancy, amenities',
    permissionKeys: ['property:manage'],
  },
  {
    key: 'payments',
    label: 'Payments & billing',
    description: 'Payments, summaries, tokens and deposits',
    permissionKeys: ['property:manage'],
  },
  {
    key: 'operations',
    label: 'Operations',
    description: 'Complaints and maintenance',
    permissionKeys: ['property:manage'],
  },
  {
    key: 'automation',
    label: 'Automation & comms',
    description: 'Automation rules, notifications, communication',
    permissionKeys: ['property:manage'],
  },
  {
    key: 'reports',
    label: 'History & reports',
    description: 'Stay history, analytics, fraud reports',
    permissionKeys: ['identity:read', 'threat:report'],
  },
];

const MODULE_BY_KEY = new Map(SUB_OWNER_NAV_MODULES.map((m) => [m.key, m]));

export function resolveSubOwnerPermissions(navKeys: string[]): string[] {
  const keys = new Set<string>();
  for (const navKey of navKeys) {
    const mod = MODULE_BY_KEY.get(navKey);
    if (!mod) continue;
    for (const p of mod.permissionKeys) keys.add(p);
  }
  return [...keys];
}

export function assertValidNavKeys(navKeys: string[]) {
  const invalid = navKeys.filter((k) => !MODULE_BY_KEY.has(k));
  if (invalid.length) {
    throw new Error(`Unknown access modules: ${invalid.join(', ')}`);
  }
  if (!navKeys.length) {
    throw new Error('Select at least one access module');
  }
}
