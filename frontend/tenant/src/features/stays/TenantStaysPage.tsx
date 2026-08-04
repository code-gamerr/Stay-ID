import { BedDouble, Calendar } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchTenantMe } from '../../api/queries';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

function formatDate(value?: string | null) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function TenantStaysPage() {
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });

  if (me.isLoading) return <p className="text-sm text-ink-muted">Loading stays…</p>;
  if (me.isError || !me.data) {
    return <p className="text-sm text-danger">Could not load stay history.</p>;
  }

  const current = me.data.profile.current_accommodation;
  const history = me.data.stay_history?.history ?? [];
  const hasActive = me.data.billing_summary.has_active_stay || me.data.profile.active_stay;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold text-ink">Stays</h1>
        <p className="text-sm text-ink-muted">Current accommodation and past stay history.</p>
      </div>

      {current && hasActive ? (
        <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-brand to-teal-500 p-5 text-white shadow-card">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/80">Current stay</p>
          <h2 className="mt-1 font-display text-xl font-bold">{current.property_name}</h2>
          <p className="mt-1 text-sm text-white/90">
            Room {current.room_number ?? '—'}
            {current.city ? ` · ${current.city}` : ''}
          </p>
          {current.checkin_at ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-white/80">
              <Calendar size={14} />
              Checked in {formatDate(current.checkin_at)}
            </p>
          ) : null}
        </section>
      ) : (
        <Card>
          <EmptyState
            icon={<BedDouble size={28} />}
            title="No active stay"
            description="When your PG owner checks you in, your current stay will appear here."
          />
        </Card>
      )}

      <section className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
          History ({me.data.stay_history?.total_stays ?? history.length})
        </p>
        {!history.length ? (
          <Card>
            <EmptyState title="No past stays yet" description="Completed stays will show up after check-out." />
          </Card>
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card divide-y divide-line">
            {history.map((stay) => (
              <li key={stay.stay_id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{stay.property_name}</p>
                    <p className="text-sm text-ink-muted">
                      Room {stay.room_number}
                      {stay.city ? ` · ${stay.city}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-ink-faint">
                      {formatDate(stay.checkin_at)}
                      {stay.checkout_completed_at
                        ? ` → ${formatDate(stay.checkout_completed_at)}`
                        : null}
                    </p>
                  </div>
                  <Badge tone={stay.status === 'ACTIVE' ? 'brand' : 'neutral'}>
                    {stay.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
