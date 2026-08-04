import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Activity, AlertOctagon, FileSearch, Layers, Repeat, ShieldAlert } from 'lucide-react';
import { fetchAdminThreatMonitoring, formatRelativeTime } from '../../../api/queries';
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

export function AdminThreatMonitoringPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-threat-monitoring'],
    queryFn: fetchAdminThreatMonitoring,
  });

  if (isLoading) {
    return <p className="text-sm text-ink-muted">Loading threat feed…</p>;
  }

  if (isError || !data) {
    return (
      <EmptyState
        title="Could not load threat monitoring"
        description={getApiErrorMessage(error, 'Check API and admin permissions.')}
      />
    );
  }

  const { summary } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Threat monitoring"
        description="Live fraud queue, investigations, risk events, and complaint escalations."
        action={
          <Link to="/admin/fraud" className="text-sm font-semibold text-brand hover:underline">
            Open fraud investigations →
          </Link>
        }
      />

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open fraud reports"
          value={summary.open_fraud_cases}
          icon={ShieldAlert}
          tone="rust"
          to="/admin/fraud"
        />
        <StatCard
          label="Active investigations"
          value={summary.open_investigations}
          icon={FileSearch}
          tone="admin"
        />
        <StatCard
          label="Risk events (7d)"
          value={summary.risk_events_7d}
          icon={Activity}
          tone="gold"
        />
        <StatCard
          label="Escalations (7d)"
          value={summary.escalations_7d}
          icon={AlertOctagon}
          tone="brand"
        />
      </StaggerGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-bold text-ink">Risk events by source (7d)</h3>
          {data.risk_events_by_source.length ? (
            <ul className="space-y-2 text-sm">
              {data.risk_events_by_source.map((row) => (
                <li
                  key={row.source}
                  className="flex items-center justify-between rounded-xl border border-line/60 px-3 py-2"
                >
                  <span className="font-medium text-ink">{row.source.replace(/_/g, ' ')}</span>
                  <span className="font-semibold text-ink">{row.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">No risk events in the last 7 days.</p>
          )}
          {summary.in_review_fraud_cases > 0 ? (
            <p className="mt-3 text-xs text-ink-faint">
              {summary.in_review_fraud_cases} fraud report
              {summary.in_review_fraud_cases === 1 ? '' : 's'} currently in review.
            </p>
          ) : null}
        </Card>

        <Card>
          <div className="mb-3 flex items-center gap-2">
            <Repeat size={16} className="text-rust" />
            <h3 className="font-bold text-ink">Repeat offenders</h3>
          </div>
          <p className="mb-3 text-xs text-ink-muted">
            Tenants with 2+ fraud reports — {summary.repeat_offenders} tracked.
          </p>
          {data.repeat_offenders.length ? (
            <ul className="divide-y divide-line">
              {data.repeat_offenders.map((u) => (
                <li key={u.user_id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="font-medium text-ink">{u.full_name}</p>
                    <p className="text-xs text-ink-muted">
                      {u.fraud_report_count} reports
                      {u.latest_fraud_report_at
                        ? ` · last ${formatRelativeTime(u.latest_fraud_report_at)}`
                        : ''}
                    </p>
                  </div>
                  <Badge tone={riskBadgeTone(u.fraud_risk_level)}>{u.fraud_risk_level}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">No repeat offenders on record.</p>
          )}
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <div className="border-b border-line px-4 py-3">
          <h3 className="font-bold text-ink">Open fraud queue</h3>
          <p className="text-xs text-ink-muted">Reports awaiting triage or review.</p>
        </div>
        {data.open_fraud_reports.length ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-paper/80 text-xs font-bold uppercase text-ink-muted">
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reported</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.open_fraud_reports.map((r) => (
                <tr key={r.fraud_report_id}>
                  <td className="px-4 py-3 font-medium">{r.tenant_name}</td>
                  <td className="px-4 py-3">{r.category.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3">
                    <Badge tone={riskBadgeTone(r.risk_level)}>{r.risk_level}</Badge>
                  </td>
                  <td className="px-4 py-3">{r.status.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 text-ink-muted">{formatRelativeTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="px-4 py-6 text-sm text-ink-muted">No open fraud reports right now.</p>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="overflow-x-auto p-0">
          <div className="border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <FileSearch size={16} className="text-admin" />
              <h3 className="font-bold text-ink">Active investigations</h3>
            </div>
          </div>
          {data.active_investigations.length ? (
            <ul className="divide-y divide-line">
              {data.active_investigations.map((i) => (
                <li key={i.investigation_id} className="px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-ink">{i.tenant_name}</p>
                      <p className="text-xs text-ink-muted">{i.category.replace(/_/g, ' ')}</p>
                    </div>
                    <Badge tone={riskBadgeTone(i.risk_level)}>{i.risk_level}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-faint">Opened {formatRelativeTime(i.opened_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-sm text-ink-muted">No open investigations.</p>
          )}
        </Card>

        <Card className="overflow-x-auto p-0">
          <div className="border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <Layers size={16} className="text-gold" />
              <h3 className="font-bold text-ink">Complaint escalations</h3>
            </div>
          </div>
          {data.recent_escalations.length ? (
            <ul className="divide-y divide-line">
              {data.recent_escalations.map((e) => (
                <li key={e.escalation_id} className="px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{e.complaint_title}</p>
                      <p className="text-xs text-ink-muted">
                        {e.property_name ?? 'Unknown property'} · Level {e.level} ·{' '}
                        {e.complaint_priority}
                      </p>
                    </div>
                    <Badge tone="warn">{e.complaint_status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">{e.reason}</p>
                  <p className="mt-1 text-xs text-ink-faint">{formatRelativeTime(e.escalated_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-sm text-ink-muted">No complaint escalations logged yet.</p>
          )}
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <div className="border-b border-line px-4 py-3">
          <h3 className="font-bold text-ink">Risk event stream</h3>
          <p className="text-xs text-ink-muted">Latest entries from threat.risk_events.</p>
        </div>
        {data.recent_risk_events.length ? (
          <ul className="divide-y divide-line">
            {data.recent_risk_events.map((e) => (
              <li key={e.risk_event_id} className="px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">
                      {e.tenant_name ?? 'Unknown tenant'}{' '}
                      <span className="text-ink-faint">· {e.source.replace(/_/g, ' ')}</span>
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
    </div>
  );
}
