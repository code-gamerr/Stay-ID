import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { StatCard } from '../../../components/ui/StatCard';
import { StaggerGrid } from '../../../components/motion/StaggerGrid';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchAdminDashboard, formatRelativeTime } from '../../../api/queries';
import { Users, Building, ShieldAlert, UserX } from 'lucide-react';

export function AdminOverviewPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: fetchAdminDashboard,
  });

  if (isLoading) return <p className="text-sm text-ink-muted">Loading…</p>;
  if (isError || !data) {
    return <EmptyState title="Could not load admin dashboard" description="Check API and admin permissions." />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Admin overview"
        description="Platform-wide metrics from the database."
      />

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Users" value={data.totalUsers} icon={Users} tone="admin" />
        <StatCard label="Properties" value={data.totalProperties} icon={Building} tone="success" />
        <StatCard label="Open fraud cases" value={data.openFraudCases} icon={ShieldAlert} tone="rust" />
        <StatCard label="High-risk users" value={data.highRiskUsers} icon={UserX} tone="gold" />
      </StaggerGrid>

      <section className="overflow-hidden rounded-2xl border border-line/80 bg-white shadow-card">
        <div className="border-b border-line/70 bg-admin-soft/40 px-5 py-3">
          <h3 className="font-display text-base font-bold text-ink">Recent alerts</h3>
        </div>
        {data.alerts.length === 0 ? (
          <p className="px-5 py-6 text-sm text-ink-muted">No recent fraud alerts.</p>
        ) : (
          <ul className="divide-y divide-line/60">
            {data.alerts.map((a) => (
              <li
                key={`${a.text}-${a.time}`}
                className="flex items-start justify-between gap-3 px-5 py-3.5 text-sm"
              >
                <span className="min-w-0 font-medium text-ink">{a.text}</span>
                <span className="shrink-0 text-xs text-ink-faint">{formatRelativeTime(a.time)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
