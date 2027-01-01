import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OwnerFrame } from '../../../components/layout/OwnerShellLayout';
import { Overview } from './OwnerDashboardHome';

const properties = [
  { propertyId: 'garden', propertyName: 'Garden House' },
  { propertyId: 'lake', propertyName: 'Lakeview Residency' },
];

const payments = [
  ['Aanya Sharma', '₹12,000 / ₹12,000', 'Paid'],
  ['Rohan Mehta', '₹0 / ₹9,500', 'Pending'],
  ['Ishita Verma', '₹8,500 / ₹8,500', 'Paid'],
  ['Kabir Singh', '₹0 / ₹11,000', 'Overdue'],
  ['Neha Patel', '₹10,500 / ₹10,500', 'Paid'],
  ['Arjun Rao', '₹0 / ₹8,000', 'Pending'],
].map(([tenant, amount, status]) => ({ tenant, amount, status }));

export function Component() {
  const [id, setId] = useState('');
  const [activeTenants, vacantRooms, pendingCheckins] = id === 'garden' ? [48, 12, 3] : id === 'lake' ? [36, 4, 1] : [84, 16, 4];
  const recentPayments = payments.filter((_, i) => !id || i % 2 === (id === 'garden' ? 0 : 1));
  const alerts = [
    ...(!id || id === 'lake' ? [{ text: '1 overdue payment', tone: 'danger' }, { text: '3 pending payments', tone: 'warn' }] : []),
    { text: pendingCheckins + (pendingCheckins === 1 ? ' pending check-in' : ' pending check-ins'), tone: 'brand' },
    ...(!id || id === 'garden' ? [{ text: '2 checkouts in progress', tone: 'brand' }] : []),
  ];
  return (
    <OwnerFrame preview account={<>
      <span className="text-xs font-semibold text-ink-muted">Sample data</span>
      <Link className="hidden min-[375px]:block rounded-lg bg-brand-dark px-3 py-2 text-xs font-semibold text-surface" to="/login">Sign in</Link>
    </>}>
      <Overview id={id} properties={properties} onChange={setId} data={{
        activeTenants, vacantRooms, pendingCheckins, totalTenants: activeTenants + pendingCheckins,
        occupancyRate: Math.round(activeTenants * 100 / (activeTenants + vacantRooms)),
        alerts, recentPayments,
        recentActivity: recentPayments.map((p, i) => ({
          text: p.tenant + (i === 1 ? ' — reserved' : ' — active'),
          time: new Date(Date.now() - (i * 34 + 7) * 60000).toISOString(),
        })),
      }} />
    </OwnerFrame>
  );
}
