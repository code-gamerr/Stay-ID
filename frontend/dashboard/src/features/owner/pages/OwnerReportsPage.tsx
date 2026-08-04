import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { fetchOwnerReports, fetchProperties } from '../../../api/queries';
import { downloadCsv } from '../../../lib/download-csv';

function presetRange(preset: 'daily' | 'weekly' | 'monthly') {
  const to = new Date();
  const from = new Date();
  if (preset === 'daily') from.setDate(from.getDate() - 1);
  if (preset === 'weekly') from.setDate(from.getDate() - 7);
  if (preset === 'monthly') from.setMonth(from.getMonth() - 1);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export function OwnerReportsPage() {
  const [propertyId, setPropertyId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const { data, isLoading } = useQuery({
    queryKey: ['owner-reports', propertyId, from, to],
    queryFn: () => fetchOwnerReports({ propertyId: propertyId || undefined, from: from || undefined, to: to || undefined }),
  });

  const exportRows = useMemo(() => {
    if (!data) return [];
    const rows: Record<string, string | number>[] = [];
    for (const r of data.revenueByMonth) {
      rows.push({ section: 'Revenue by month', label: r.month, amount: r.amount });
    }
    for (const p of data.propertyBreakdown) {
      rows.push({
        section: 'Property breakdown',
        label: p.propertyName,
        paid: p.paidAmount,
        pending: p.pendingAmount,
      });
    }
    rows.push({
      section: 'Dues summary',
      label: 'Overdue count',
      amount: data.duesSummary.overdueCount,
    });
    rows.push({
      section: 'Dues summary',
      label: 'Pending amount',
      amount: data.duesSummary.pendingAmount,
    });
    return rows;
  }, [data]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Reports"
        description="Occupancy, revenue and dues trends across properties."
        action={
          data ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  `stayid-reports-${from || 'all'}-${to || 'all'}.csv`,
                  ['Section', 'Label', 'Amount / Paid', 'Pending'],
                  exportRows.map((r) => [
                    String(r.section ?? ''),
                    String(r.label ?? ''),
                    String(r.amount ?? r.paid ?? ''),
                    String(r.pending ?? ''),
                  ]),
                )
              }
            >
              Export CSV
            </Button>
          ) : undefined
        }
      />
      <Card className="grid gap-3 md:grid-cols-4">
        <div className="md:col-span-4 flex flex-wrap gap-2">
          {(['daily', 'weekly', 'monthly'] as const).map((preset) => (
            <Button
              key={preset}
              size="sm"
              variant="secondary"
              onClick={() => {
                const r = presetRange(preset);
                setFrom(r.from);
                setTo(r.to);
              }}
            >
              {preset === 'daily' ? 'Last 24h' : preset === 'weekly' ? 'Last 7 days' : 'Last 30 days'}
            </Button>
          ))}
        </div>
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
