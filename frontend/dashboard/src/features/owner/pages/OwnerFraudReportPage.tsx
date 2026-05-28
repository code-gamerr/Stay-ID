import { FormEvent, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchFraudReports } from '../../../api/queries';
import { api } from '../../../lib/api';
import { Badge } from '../../../components/ui/Badge';
import { ShieldAlert } from 'lucide-react';

export function OwnerFraudReportPage() {
  const queryClient = useQueryClient();
  const reports = useQuery({ queryKey: ['fraud-reports'], queryFn: fetchFraudReports });

  const [reportedUserId, setReportedUserId] = useState('');
  const [category, setCategory] = useState('Property Damage');
  const [description, setDescription] = useState('');

  const submit = useMutation({
    mutationFn: () =>
      api.post('/threat/fraud-reports', {
        reportedUserId,
        category,
        description,
      }),
    onSuccess: () => {
      setDescription('');
      setReportedUserId('');
      queryClient.invalidateQueries({ queryKey: ['fraud-reports'] });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!reportedUserId || !description) return;
    submit.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Fraud reporting" description="Submit incidents to platform administrators." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4">
          <h3 className="flex items-center gap-2 font-bold text-ink">
            <ShieldAlert className="text-rust" size={18} />
            New report
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="text-sm block">
              <span className="mb-1.5 block font-semibold">Reported user ID</span>
              <input
                required
                value={reportedUserId}
                onChange={(e) => setReportedUserId(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                placeholder="UUID from tenant profile"
              />
            </label>
            <label className="text-sm block">
              <span className="mb-1.5 block font-semibold">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
              >
                <option>Property Damage</option>
                <option>Payment Fraud</option>
                <option>Tenant Misbehavior</option>
                <option>Identity Theft</option>
              </select>
            </label>
            <label className="text-sm block">
              <span className="mb-1.5 block font-semibold">Description</span>
              <textarea
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-24 w-full rounded-xl border border-line px-3 py-2 text-sm"
              />
            </label>
            <Button type="submit" disabled={submit.isPending} className="w-full">
              {submit.isPending ? 'Submitting…' : 'Submit report'}
            </Button>
            {submit.isError && <p className="text-sm text-rust">Submit failed. Check user id and permissions.</p>}
          </form>
        </Card>

        <Card>
          <h3 className="mb-4 font-bold text-ink">Reports</h3>
          {reports.isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
          {reports.isError && (
            <EmptyState title="Cannot load reports" description="Requires threat investigation permission." />
          )}
          {reports.data?.length === 0 && !reports.isLoading && (
            <EmptyState title="No reports" description="Submitted reports will appear here." />
          )}
          <ul className="space-y-3">
            {reports.data?.map((r) => (
              <li key={r.fraud_report_id} className="rounded-xl border border-line p-3 text-sm">
                <p className="font-semibold text-ink">{r.tenant_name}</p>
                <p className="text-xs text-ink-muted">{r.category}</p>
                <div className="mt-2 flex gap-2">
                  <Badge tone="neutral">{r.status}</Badge>
                  <Badge tone={r.risk_level === 'HIGH' ? 'danger' : 'warn'}>{r.risk_level}</Badge>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
