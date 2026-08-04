import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchProperties, fetchStays, formatRelativeTime } from '../../../api/queries';
import { Badge } from '../../../components/ui/Badge';

export function OwnerStayHistoryPage() {
  const [status, setStatus] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const { data: stays = [], isLoading, isError } = useQuery({
    queryKey: ['stay-history', status, propertyId],
    queryFn: () =>
      fetchStays({
        status: status || undefined,
        propertyId: propertyId || undefined,
      }),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Stay history" description="All stays across your properties." />
      <div className="grid gap-3 sm:grid-cols-2">
        <select
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
          className="rounded-xl border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="">All properties</option>
          {properties.data?.map((p) => (
            <option key={p.propertyId} value={p.propertyId}>
              {p.propertyName}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="RESERVED">Reserved</option>
          <option value="CHECKOUT_PENDING">Checkout pending</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>
      {isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {isError && <EmptyState title="Could not load stays" />}
      {!isLoading && stays.length === 0 && <EmptyState title="No stay history" />}
      <div className="space-y-3">
        {stays.map((s) => (
          <Card key={s.stay_id} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-ink">{s.full_name}</p>
              <p className="text-xs text-ink-muted">
                {s.property_name}
                {s.property_type_label ? ` · ${s.property_type_label}` : ''}
                {s.city ? ` · ${s.city}` : ''} · Room {s.room_number} ·{' '}
                {formatRelativeTime(s.checkin_at)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={s.status === 'ACTIVE' ? 'success' : 'neutral'}>{s.status}</Badge>
              <Link to={`/owner/tenants/${s.user_id}`} className="text-sm font-semibold text-brand">
                Profile
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
