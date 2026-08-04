import { useQuery } from '@tanstack/react-query';
import { Building, IndianRupee, ShieldAlert, Users } from 'lucide-react';
import {
  fetchAdminAnalytics,
  fetchAdminDashboard,
  fetchAdminPaymentSummary,
  fetchAdminProperties,
} from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { StatCard } from '../../../components/ui/StatCard';
import { StaggerGrid } from '../../../components/motion/StaggerGrid';

function formatInr(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

export function AdminAnalyticsPage() {
  const analytics = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: fetchAdminAnalytics,
    retry: false,
  });
  const dashboard = useQuery({ queryKey: ['admin-dashboard'], queryFn: fetchAdminDashboard });
  const paymentSummary = useQuery({
    queryKey: ['admin-payment-summary-analytics'],
    queryFn: () => fetchAdminPaymentSummary(),
  });
  const properties = useQuery({ queryKey: ['admin-properties'], queryFn: fetchAdminProperties });

  const loading = dashboard.isLoading || paymentSummary.isLoading || properties.isLoading;
  const error = dashboard.isError && paymentSummary.isError && properties.isError;

  if (loading) return <p className="text-sm text-ink-muted">Loading analytics…</p>;
  if (error) {
    return (
      <EmptyState title="Could not load analytics" description="Check API and admin permissions." />
    );
  }

  const dash = dashboard.data;
  const payments = paymentSummary.data;
  const props = properties.data ?? [];

  const pendingApproval = props.filter((p) => p.approval_status === 'PENDING').length;
  const rejectedProperties = props.filter((p) => p.approval_status === 'REJECTED').length;
  const activeProperties = props.filter((p) => p.is_active).length;

  const totalUsers = analytics.data?.total_users ?? Number(dash?.totalUsers ?? 0);
  const totalProperties =
    analytics.data?.total_properties ?? Number(dash?.totalProperties ?? props.length);
  const openFraud = analytics.data?.open_fraud_cases ?? dash?.openFraudCases ?? 0;
  const highRisk = analytics.data?.high_risk_users ?? dash?.highRiskUsers ?? 0;
  const totalPending =
    analytics.data?.total_pending_inr ?? payments?.totals.total_pending ?? 0;
  const totalCollected =
    analytics.data?.total_collected_inr ?? payments?.totals.total_collected ?? 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Analytics"
        description="Platform-wide metrics from live dashboard, payment, and property data."
      />

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Users" value={String(totalUsers)} icon={Users} tone="brand" />
        <StatCard label="Properties" value={String(totalProperties)} icon={Building} tone="success" />
        <StatCard label="Open fraud cases" value={openFraud} icon={ShieldAlert} tone="rust" />
        <StatCard label="High-risk users" value={highRisk} icon={ShieldAlert} tone="gold" />
      </StaggerGrid>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 font-semibold text-ink">
            <IndianRupee size={18} className="text-brand" />
            Payment overview
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Total pending</dt>
              <dd className="font-semibold text-rust">{formatInr(totalPending)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Total collected</dt>
              <dd className="font-semibold text-success">{formatInr(totalCollected)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Tenants with balance</dt>
              <dd className="font-semibold text-ink">
                {payments?.totals.with_balance_count ?? '—'}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="font-semibold text-ink">Property verification</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Active listings</dt>
              <dd className="font-semibold text-ink">{activeProperties}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Pending approval</dt>
              <dd className="font-semibold text-ink">
                {analytics.data?.pending_approval_properties ?? pendingApproval}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Rejected</dt>
              <dd className="font-semibold text-ink">{rejectedProperties}</dd>
            </div>
          </dl>
        </Card>
      </div>

      {dash && dash.alerts.length > 0 && (
        <Card>
          <h3 className="mb-3 font-bold text-ink">Recent fraud alerts</h3>
          <ul className="space-y-2 text-sm">
            {dash.alerts.map((a) => (
              <li key={`${a.text}-${a.time}`} className="flex justify-between border-b border-line/60 py-2">
                <span>{a.text}</span>
                <span className="text-ink-faint">{new Date(a.time).toLocaleString('en-IN')}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
