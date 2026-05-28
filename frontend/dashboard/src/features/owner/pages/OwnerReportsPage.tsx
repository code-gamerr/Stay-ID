import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchOwnerReports, fetchProperties } from '../../../api/queries';

export function OwnerReportsPage() {
  const [propertyId, setPropertyId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const { data, isLoading } = useQuery({
    queryKey: ['owner-reports', propertyId, from, to],
    queryFn: () => fetchOwnerReports({ propertyId: propertyId || undefined, from: from || undefined, to: to || undefined }),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Reports" description="Occupancy, revenue and dues trends across properties." />
      <Card className="grid gap-3 md:grid-cols-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase text-ink-muted">Property</p>
          <select
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            className="w-full rounded-xl border border-line px-3 py-2 text-sm"
          >
            <option value="">All properties</option>
            {properties.data?.map((p) => (
              <option key={p.propertyId} value={p.propertyId}>
                {p.propertyName}
              </option>
            ))}
          </select>
        </div>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase text-ink-muted">From</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-full rounded-xl border border-line px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase text-ink-muted">To</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-full rounded-xl border border-line px-3 py-2" />
        </label>
      </Card>
      {isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {data && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard label="Overdue invoices" value={String(data.duesSummary.overdueCount)} />
            <MetricCard label="Pending invoices" value={String(data.duesSummary.pendingCount)} />
            <MetricCard label="Overdue amount" value={`₹${data.duesSummary.overdueAmount.toLocaleString('en-IN')}`} />
            <MetricCard label="Pending amount" value={`₹${data.duesSummary.pendingAmount.toLocaleString('en-IN')}`} />
          </div>
          <Card>
            <p className="mb-2 text-sm font-semibold text-ink">Revenue by month</p>
            <div className="space-y-1 text-sm">
              {data.revenueByMonth.length === 0 && <p className="text-ink-muted">No paid payments in selected period.</p>}
              {data.revenueByMonth.map((r) => (
                <div key={r.month} className="flex items-center justify-between">
                  <span>{r.month}</span>
                  <span className="font-semibold">₹{r.amount.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <p className="mb-2 text-sm font-semibold text-ink">Property-wise collection</p>
            <div className="space-y-2 text-sm">
              {data.propertyBreakdown.map((row) => (
                <div key={row.propertyId} className="rounded-lg border border-line px-3 py-2">
                  <p className="font-medium">{row.propertyName}</p>
                  <p className="text-ink-muted">Paid ₹{row.paidAmount.toLocaleString('en-IN')} · Pending ₹{row.pendingAmount.toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
      {!isLoading && !data && (
        <EmptyState title="No report data" description="Dashboard metrics could not be loaded." />
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <p className="text-xs font-semibold uppercase text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
    </Card>
  );
}
