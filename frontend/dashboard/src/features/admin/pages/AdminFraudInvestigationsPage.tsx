import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchFraudReports } from '../../../api/queries';
import { Badge } from '../../../components/ui/Badge';

export function AdminFraudInvestigationsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');

  const { data: reports = [], isLoading, isError } = useQuery({
    queryKey: ['fraud-reports'],
    queryFn: fetchFraudReports,
  });

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (riskFilter && r.risk_level !== riskFilter) return false;
      return true;
    });
  }, [reports, statusFilter, riskFilter]);

  const statuses = useMemo(() => [...new Set(reports.map((r) => r.status))].sort(), [reports]);
  const risks = useMemo(() => [...new Set(reports.map((r) => r.risk_level))].sort(), [reports]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Fraud investigations" description="All fraud reports in the system." />
      <div className="grid gap-3 sm:grid-cols-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-xl border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="">All risk levels</option>
          {risks.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>
      {isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {isError && <EmptyState title="Could not load reports" />}
      {!isLoading && filtered.length === 0 && <EmptyState title="No fraud reports" />}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-paper/80 text-xs font-bold uppercase text-ink-muted">
              <th className="px-4 py-3">Tenant</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Risk</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((r) => (
              <tr key={r.fraud_report_id}>
                <td className="px-4 py-3 font-medium">{r.tenant_name}</td>
                <td className="px-4 py-3">{r.category}</td>
                <td className="px-4 py-3">
                  <Badge tone={r.risk_level === 'HIGH' ? 'danger' : 'warn'}>{r.risk_level}</Badge>
                </td>
                <td className="px-4 py-3">{r.status}</td>
                <td className="px-4 py-3 text-ink-muted">
                  {new Date(r.created_at).toLocaleDateString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
