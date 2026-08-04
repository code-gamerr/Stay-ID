import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchProperties, fetchStays } from '../../../api/queries';
import { Badge } from '../../../components/ui/Badge';

export function OwnerPendingCheckinsPage() {
  const [propertyId, setPropertyId] = useState('');
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const { data: stays = [], isLoading } = useQuery({
    queryKey: ['pending-checkins', propertyId],
    queryFn: () =>
      fetchStays({
        status: 'RESERVED',
        propertyId: propertyId || undefined,
      }),
  });

  const filtered = stays;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader title="Pending check-ins" description="Stays in RESERVED status awaiting check-in." />
      <select
        value={propertyId}
        onChange={(e) => setPropertyId(e.target.value)}
        className="w-full max-w-md rounded-xl border border-line bg-white px-3 py-2 text-sm"
      >
        <option value="">All properties</option>
        {properties.data?.map((p) => (
          <option key={p.propertyId} value={p.propertyId}>
            {p.propertyName}
          </option>
        ))}
      </select>
      {isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {!isLoading && filtered.length === 0 && (
        <EmptyState title="No pending check-ins" description="Reserved stays will show here." />
      )}
      {filtered.map((s) => (
        <Card key={s.stay_id}>
          <p className="font-semibold text-ink">{s.full_name}</p>
          <p className="text-xs text-ink-muted">
            {s.property_name} · Room {s.room_number}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Reserved {Math.max(1, Math.floor((Date.now() - new Date(s.checkin_at).getTime()) / 86_400_000))} day(s)
            ago
          </p>
          <div className="mt-2">
            <Badge tone="warn">{s.status}</Badge>
          </div>
          <div className="mt-3">
            <Link to={`/owner/check-in?userId=${s.user_id}`} className="text-sm font-semibold text-brand hover:underline">
              Continue check-in →
            </Link>
          </div>
        </Card>
      ))}
    </div>
  );
}
