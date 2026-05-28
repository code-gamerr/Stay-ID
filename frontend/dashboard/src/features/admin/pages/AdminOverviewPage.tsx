import { useQuery } from '@tanstack/react-query';
import { Card } from '../../../components/ui/Card';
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
        <StatCard label="Users" value={data.totalUsers} icon={Users} tone="brand" />
        <StatCard label="Properties" value={data.totalProperties} icon={Building} tone="success" />
        <StatCard label="Open fraud cases" value={data.openFraudCases} icon={ShieldAlert} tone="rust" />
        <StatCard label="High-risk users" value={data.highRiskUsers} icon={UserX} tone="gold" />
      </StaggerGrid>
      <Card>
        <h3 className="mb-4 font-bold text-ink">Recent alerts</h3>
        {data.alerts.length === 0 ? (
          <p className="text-sm text-ink-muted">No recent fraud alerts.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {data.alerts.map((a) => (
              <li key={`${a.text}-${a.time}`} className="flex justify-between border-b border-line/60 py-2">
                <span>{a.text}</span>
                <span className="text-ink-faint">{formatRelativeTime(a.time)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
