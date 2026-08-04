import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { fetchStays } from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { TenantDeviceApprovalsPanel } from '../../../components/owner/TenantDeviceApprovalsPanel';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { useSessionStore } from '../../../store/session';

import type { StayRow } from '../../../types/api';

type TenantGroup = {
  user_id: string;
  full_name: string;
  phone: string;
  stays: StayRow[];
  activeStay?: StayRow;
  latestStay: StayRow;
};

function uniqueProperties(stays: StayRow[]) {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const s of stays) {
    if (!seen.has(s.property_id)) {
      seen.add(s.property_id);
      names.push(s.property_name);
    }
  }
  return names;
}

export function OwnerTenantsPage() {
  const isSubOwner = useSessionStore((s) => s.isSubOwner);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('ALL');
  const [propertyId, setPropertyId] = useState('');
  const { data: stays = [], isLoading, isError } = useQuery({
    queryKey: ['owner-stays'],
    queryFn: () => fetchStays(),
  });
  const properties = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of stays) {
      if (!seen.has(s.property_id)) seen.set(s.property_id, s.property_name);
    }
    return [...seen.entries()].map(([id, name]) => ({ id, name }));
  }, [stays]);

  const tenants = useMemo(() => {
    const byUser = new Map<string, StayRow[]>();
    for (const s of stays) {
      const list = byUser.get(s.user_id) ?? [];
      list.push(s);
      byUser.set(s.user_id, list);
    }

    const groups: TenantGroup[] = [...byUser.entries()].map(([userId, userStays]) => {
      const sorted = [...userStays].sort(
        (a, b) => new Date(b.checkin_at).getTime() - new Date(a.checkin_at).getTime(),
      );
      return {
        user_id: userId,
        full_name: sorted[0].full_name,
        phone: sorted[0].phone,
        stays: sorted,
        activeStay: sorted.find(
          (s) => s.status === 'ACTIVE' || s.status === 'CHECKOUT_PENDING',
        ),
        latestStay: sorted[0],
      };
    });

    return groups.filter((t) => {
      const matchProperty =
        !propertyId || t.stays.some((s) => s.property_id === propertyId);
      const matchStatus =
        status === 'ALL' ||
        (status === 'ACTIVE'
          ? Boolean(t.activeStay)
          : t.stays.some((s) => s.status === status));
      const q = query.trim().toLowerCase();
      const propertyNames = uniqueProperties(t.stays).join(' ').toLowerCase();
      const matchesQuery =
        !q ||
        t.full_name.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        propertyNames.includes(q);
      return matchProperty && matchStatus && matchesQuery;
    });
  }, [stays, query, status, propertyId]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Manage tenants"
        description="Find a tenant, review rent, and open their profile for payments and stay history."
        action={
          <Link
            to="/owner/tenants/register"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-brand-dark px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/25"
          >
            Register tenant
            <ArrowUpRight size={16} />
          </Link>
        }
      />

      {!isSubOwner ? <TenantDeviceApprovalsPanel hideWhenEmpty /> : null}

      <div className="grid gap-3 rounded-2xl border border-line/80 bg-white p-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          className="touch-input rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm lg:col-span-2"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by tenant, phone, PG name, city..."
        />
        <select
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
          className="touch-input rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm"
        >
          <option value="">All properties</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="touch-input rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm"
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Currently staying</option>
          <option value="RESERVED">Reserved</option>
          <option value="CHECKOUT_PENDING">Checkout pending</option>
          <option value="COMPLETED">Checked out</option>
        </select>
      </div>

      {isLoading && <p className="text-sm text-ink-muted">Loading tenants…</p>}
      {isError && (
        <EmptyState title="Could not load tenants" description="Check API connection and authentication." />
      )}
      {!isLoading && !isError && tenants.length === 0 && (
        <EmptyState
          title="No tenants yet"
          description="Register a tenant or complete a check-in to see them listed here."
        />
      )}

      {!isLoading && !isError && tenants.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-line/80 bg-white shadow-card">
          <ul className="divide-y divide-line/70">
            {tenants.map((t) => {
              const display = t.activeStay ?? t.latestStay;
              const propertyNames = uniqueProperties(t.stays);
              const extraCount = propertyNames.length - 1;

              return (
                <li
                  key={t.user_id}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{t.full_name}</p>
                    <p className="text-xs text-ink-muted">{t.phone}</p>
                    <p className="mt-2 text-sm text-ink">
                      <span className="font-medium">{display.property_name}</span>
                      {display.property_type_label && (
                        <span className="text-ink-muted"> · {display.property_type_label}</span>
                      )}
                      <span className="text-ink-muted">
                        {t.activeStay ? (
                          <>
                            {' '}
                            · Room {display.room_number}
                          </>
                        ) : null}
                        {display.city ? ` · ${display.city}` : ''}
                      </span>
                    </p>
                    {extraCount > 0 && (
                      <p className="mt-1 text-xs text-ink-muted">
                        Also stayed at {propertyNames.slice(1).join(', ')}
                        {t.stays.length > propertyNames.length
                          ? ` · ${t.stays.length} total stays`
                          : ''}
                      </p>
                    )}
                    {t.activeStay && (t.activeStay.monthly_rent ?? 0) > 0 && (
                      <p className="mt-2 text-sm font-semibold text-brand">
                        Next month rent: ₹{t.activeStay.monthly_rent!.toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <Badge tone={t.activeStay ? 'success' : 'neutral'}>
                      {t.activeStay ? t.activeStay.status.replace(/_/g, ' ') : display.status.replace(/_/g, ' ')}
                    </Badge>
                    <Link
                      to={`/owner/tenants/${t.user_id}`}
                      className="text-sm font-semibold text-brand hover:underline"
                    >
                      Manage tenant
                    </Link>
                    {t.activeStay ? (
                      <Link
                        to={`/owner/checkout?stayId=${t.activeStay.stay_id}`}
                        className="text-sm font-semibold text-brand hover:underline"
                      >
                        Check-out
                      </Link>
                    ) : (
                      <Link
                        to={`/owner/check-in?userId=${t.user_id}`}
                        className="text-sm font-semibold text-brand hover:underline"
                      >
                        Check-in
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
