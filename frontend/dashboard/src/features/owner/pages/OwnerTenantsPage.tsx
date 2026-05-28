import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchStays } from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';

export function OwnerTenantsPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('ALL');
  const { data: stays = [], isLoading, isError } = useQuery({
    queryKey: ['owner-stays'],
    queryFn: () => fetchStays(),
  });

  const byUser = new Map<string, (typeof stays)[0]>();
  for (const s of stays) {
    if (!byUser.has(s.user_id)) byUser.set(s.user_id, s);
  }
  const tenants = useMemo(
    () =>
      [...byUser.values()].filter((t) => {
        const matchesStatus = status === 'ALL' || t.status === status;
        const q = query.trim().toLowerCase();
        const matchesQuery =
          !q ||
          t.full_name.toLowerCase().includes(q) ||
          t.phone.toLowerCase().includes(q) ||
          t.property_name.toLowerCase().includes(q);
        return matchesStatus && matchesQuery;
      }),
    [byUser, query, status],
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Tenants"
        description="Tenants with stay records on your properties."
        action={
          <Link
            to="/owner/tenants/register"
            className="text-sm font-semibold text-brand hover:underline"
          >
            Register tenant →
          </Link>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          className="rounded-xl border border-line px-3 py-2 text-sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by tenant, phone, property..."
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-line px-3 py-2 text-sm"
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="RESERVED">Reserved</option>
          <option value="CHECKOUT_PENDING">Checkout pending</option>
          <option value="COMPLETED">Completed</option>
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

      <div className="grid gap-3">
        {tenants.map((t) => (
          <Card key={t.user_id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-ink">{t.full_name}</p>
              <p className="text-xs text-ink-muted">
                {t.property_name} · Room {t.room_number}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={t.status === 'ACTIVE' ? 'success' : 'neutral'}>{t.status}</Badge>
              <Link
                to={`/owner/tenants/${t.user_id}`}
                className="text-sm font-semibold text-brand hover:underline"
              >
                View profile
              </Link>
              <Link to={`/owner/check-in?userId=${t.user_id}`} className="text-sm font-semibold text-brand hover:underline">
                Check-in
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
