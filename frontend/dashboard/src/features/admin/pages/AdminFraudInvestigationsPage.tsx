import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchFraudReports } from '../../../api/queries';
import { Badge } from '../../../components/ui/Badge';

export function AdminFraudInvestigationsPage() {
  const { data: reports = [], isLoading, isError } = useQuery({
    queryKey: ['fraud-reports'],
    queryFn: fetchFraudReports,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Fraud investigations" description="All fraud reports in the system." />
      {isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {isError && <EmptyState title="Could not load reports" />}
      {!isLoading && reports.length === 0 && <EmptyState title="No fraud reports" />}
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
            {reports.map((r) => (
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
