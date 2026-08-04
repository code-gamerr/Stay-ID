import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, ShieldAlert, TrendingDown, UserX } from 'lucide-react';
import { fetchAdminRiskMonitoring, formatRelativeTime } from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { StatCard } from '../../../components/ui/StatCard';
import { StaggerGrid } from '../../../components/motion/StaggerGrid';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { getApiErrorMessage } from '../../../lib/api-errors';

function riskBadgeTone(level: string): 'danger' | 'warn' | 'neutral' {
  if (level === 'CRITICAL' || level === 'HIGH') return 'danger';
  if (level === 'MEDIUM') return 'warn';
  return 'neutral';
}

export function AdminRiskMonitoringPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-risk-monitoring'],
    queryFn: fetchAdminRiskMonitoring,
  });

  if (isLoading) {
    return <p className="text-sm text-ink-muted">Loading risk signals…</p>;
  }

  if (isError || !data) {
    return (
      <EmptyState
        title="Could not load risk monitoring"
        description={getApiErrorMessage(error, 'Check API and admin permissions.')}
      />
    );
  }

  const { summary } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Risk monitoring"
        description="Platform-wide risk signals, fraud summaries, and reputation drift."
        action={
          <Link
            to="/admin/fraud"
            className="text-sm font-semibold text-brand hover:underline"
          >
            Open fraud investigations →
          </Link>
        }
      />

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="High / critical users"
          value={summary.high_risk_users}
          icon={UserX}
          tone="rust"
        />
        <StatCard
          label="Open fraud cases"
          value={summary.open_fraud_cases}
          icon={ShieldAlert}
          tone="gold"
          to="/admin/fraud"
        />
        <StatCard
          label="Risk events (30d)"
          value={summary.risk_events_30d}
          icon={Activity}
          tone="admin"
        />
        <StatCard
          label="Low trust scores"
          value={summary.low_trust_users}
          icon={TrendingDown}
          tone="brand"
        />
      </StaggerGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-bold text-ink">Fraud reports by risk level</h3>
          {data.fraud_by_risk.length ? (
            <ul className="space-y-2 text-sm">
              {data.fraud_by_risk.map((row) => (
                <li
                  key={row.risk_level}
                  className="flex items-center justify-between rounded-xl border border-line/60 px-3 py-2"
                >
                  <Badge tone={riskBadgeTone(row.risk_level)}>{row.risk_level}</Badge>
                  <span className="font-semibold text-ink">{row.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">No fraud reports recorded.</p>
          )}
        </Card>

        <Card>
          <h3 className="mb-3 font-bold text-ink">Fraud reports by status</h3>
          {data.fraud_by_status.length ? (
            <ul className="space-y-2 text-sm">
              {data.fraud_by_status.map((row) => (
                <li
                  key={row.status}
                  className="flex items-center justify-between rounded-xl border border-line/60 px-3 py-2"
                >
                  <span className="text-ink-muted">{row.status.replace(/_/g, ' ')}</span>
                  <span className="font-semibold text-ink">{row.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">No fraud reports recorded.</p>
          )}
          {summary.in_review_fraud_cases > 0 ? (
            <p className="mt-3 text-xs text-ink-faint">
              {summary.in_review_fraud_cases} case{summary.in_review_fraud_cases === 1 ? '' : 's'}{' '}
              currently in review.
            </p>
          ) : null}
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <div className="border-b border-line px-4 py-3">
          <h3 className="font-bold text-ink">Elevated-risk tenants</h3>
          <p className="text-xs text-ink-muted">
            Users flagged medium, high, or critical — {summary.medium_risk_users} medium,{' '}
            {summary.critical_users} critical.
          </p>
        </div>
        {data.high_risk_users.length ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-paper/80 text-xs font-bold uppercase text-ink-muted">
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3">Trust</th>
                <th className="px-4 py-3">Reports</th>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Last report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.high_risk_users.map((u) => (
                <tr key={u.user_id}>
                  <td className="px-4 py-3 font-medium">{u.full_name}</td>
                  <td className="px-4 py-3">
                    <Badge tone={riskBadgeTone(u.fraud_risk_level)}>{u.fraud_risk_level}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {u.trust_score != null ? (
                      <span className={u.trust_score < 45 ? 'font-semibold text-rust' : ''}>
                        {u.trust_score.toFixed(0)}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3">{u.fraud_report_count}</td>
                  <td className="px-4 py-3 text-ink-muted">
                    {u.active_stay ? u.property_name ?? 'Active stay' : 'Not staying'}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
                    {u.latest_fraud_report_at
                      ? formatRelativeTime(u.latest_fraud_report_at)
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="px-4 py-6 text-sm text-ink-muted">No elevated-risk tenants right now.</p>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="overflow-x-auto p-0">
          <div className="border-b border-line px-4 py-3">
            <h3 className="font-bold text-ink">Recent risk events</h3>
            <p className="text-xs text-ink-muted">Latest signals from threat.risk_events.</p>
          </div>
          {data.recent_risk_events.length ? (
            <ul className="divide-y divide-line">
              {data.recent_risk_events.map((e) => (
                <li key={e.risk_event_id} className="px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-ink">
                        {e.tenant_name ?? 'Unknown tenant'}{' '}
                        <span className="text-ink-faint">· {e.source}</span>
                      </p>
                      <p className="mt-0.5 text-sm text-ink-muted">{e.reason}</p>
                    </div>
                    <Badge tone={riskBadgeTone(e.risk_level)}>{e.risk_level}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-faint">{formatRelativeTime(e.created_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-sm text-ink-muted">No risk events logged yet.</p>
          )}
        </Card>

        <Card className="overflow-x-auto p-0">
          <div className="border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} className="text-gold" />
              <h3 className="font-bold text-ink">Reputation drift alerts</h3>
            </div>
            <p className="text-xs text-ink-muted">Tenants with trust score below 45.</p>
          </div>
          {data.reputation_alerts.length ? (
            <ul className="divide-y divide-line">
              {data.reputation_alerts.map((r) => (
                <li key={r.user_id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="font-medium text-ink">{r.full_name}</p>
                    <p className="text-xs text-ink-muted">
                      {r.fraud_report_count} report{r.fraud_report_count === 1 ? '' : 's'} ·{' '}
                      updated {formatRelativeTime(r.recalculated_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-rust">{r.trust_score.toFixed(0)}</p>
                    <Badge tone={riskBadgeTone(r.fraud_risk_level)} className="mt-1">
                      {r.fraud_risk_level}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-sm text-ink-muted">
              No low-trust reputation alerts. Scores look healthy.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
