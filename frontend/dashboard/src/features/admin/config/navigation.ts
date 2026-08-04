import type { LucideIcon } from 'lucide-react';
import {
  AlertOctagon,
  BarChart3,
  Building2,
  CreditCard,
  Database,
  FileText,
  Key,
  LifeBuoy,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';

export type AdminNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

export type AdminNavSection = {
  title: string;
  items: AdminNavItem[];
};

/** Grouped admin IA — flat peers become scannable hubs. */
export const adminNavSections: AdminNavSection[] = [
  {
    title: 'Overview',
    items: [
      { to: '/admin', label: 'Overview', icon: ShieldCheck },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/admin/database', label: 'Database', icon: Database },
    ],
  },
  {
    title: 'Owners & Sales',
    items: [
      { to: '/admin/owners', label: 'PG owners', icon: Users },
      { to: '/admin/signups', label: 'Signups & sales', icon: Building2 },
      { to: '/admin/subscription-plans', label: 'Subscription plans', icon: Wallet },
      { to: '/admin/payment-summary', label: 'Payment summary', icon: CreditCard },
    ],
  },
  {
    title: 'Verification',
    items: [
      { to: '/admin/verification', label: 'User verification', icon: UserCheck },
      { to: '/admin/properties', label: 'Property verification', icon: FileText },
    ],
  },
  {
    title: 'Risk & Trust',
    items: [
      { to: '/admin/fraud', label: 'Fraud investigations', icon: AlertOctagon },
      { to: '/admin/threat', label: 'Threat monitoring', icon: AlertOctagon },
      { to: '/admin/risk', label: 'Risk monitoring', icon: Shield },
      { to: '/admin/moderation', label: 'Moderation', icon: FileText },
    ],
  },
  {
    title: 'Platform',
    items: [{ to: '/admin/audit', label: 'Audit logs', icon: Key }],
  },
  {
    title: 'Support',
    items: [{ to: '/admin/support', label: 'Tenant support', icon: LifeBuoy }],
  },
];

/** Flat list for routes that still expect `{ to, label }[]`. */
export const adminNavFlat = adminNavSections.flatMap((section) =>
  section.items.map(({ to, label }) => ({ to, label })),
);
