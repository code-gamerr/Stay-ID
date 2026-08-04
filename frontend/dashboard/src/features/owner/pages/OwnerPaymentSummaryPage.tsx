import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Printer } from 'lucide-react';
import { fetchOwnerPaymentSummary, fetchProperties } from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { downloadCsv } from '../../../lib/download-csv';
import { printPage } from '../../../lib/print-pdf';
import type { OwnerPaymentSummaryReport } from '../../../types/ownerPaymentSummary';

type BalanceFilter = '' | 'with_due' | 'paid_up';

function formatInr(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

function exportSummaryCsv(report: OwnerPaymentSummaryReport) {
  downloadCsv(
    `payment-summary-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'Tenant',
      'Phone',
      'Property',
      'Room',
      'Stay status',
      'Pending (₹)',
      'Collected (₹)',
      'Next month rent (₹)',
    ],
    report.tenants.map((t) => [
      t.full_name,
      t.phone,
      t.active_stay?.property_name ?? '—',
      t.active_stay?.room_number ?? '—',
      t.active_stay?.status ?? '—',
      String(t.pending_amount),
      String(t.collected_amount),
      t.next_month_rent != null ? String(t.next_month_rent) : '—',
    ]),
  );
}

export function OwnerPaymentSummaryPage() {
  const [propertyId, setPropertyId] = useState('');
  const [balance, setBalance] = useState<BalanceFilter>('');

  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });

  const summary = useQuery({
    queryKey: ['owner-payment-summary', propertyId, balance],
    queryFn: () =>
      fetchOwnerPaymentSummary({
        propertyId: propertyId || undefined,
        balance: balance || undefined,
      }),
  });

  const generatedLabel = useMemo(() => {
    if (!summary.data?.generated_at) return '';
    return new Date(summary.data.generated_at).toLocaleString('en-IN');
  }, [summary.data?.generated_at]);

  const report = summary.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Payment summary"
        description="Generate a tenant-wise balance report across your properties. Per-tenant detail is also on each tenant profile."
        action={
          report && report.tenants.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => exportSummaryCsv(report)}>
                <Download size={16} />
                Download CSV
              </Button>
              <Button variant="secondary" onClick={printPage}>
                <Printer size={16} />
                Print / PDF
              </Button>
            </div>
          ) : undefined
        }
      />

      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase text-ink-muted">Property</p>
          <select
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
          >
            <option value="">All properties</option>
            {properties.data?.map((p) => (
              <option key={p.propertyId} value={p.propertyId}>
                {p.propertyName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold uppercase text-ink-muted">Balance</p>
          <select
            value={balance}
            onChange={(e) => setBalance(e.target.value as BalanceFilter)}
            className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
          >
            <option value="">All tenants</option>
            <option value="with_due">With amount due</option>
            <option value="paid_up">Paid up / no balance</option>
          </select>
        </div>
        <div className="flex items-end sm:col-span-2">
          <p className="text-sm text-ink-muted">
            {summary.isLoading
              ? 'Generating summary…'
              : report
                ? `Generated ${generatedLabel} · ${report.tenants.length} tenant${report.tenants.length === 1 ? '' : 's'}`
                : 'Select filters to generate'}
          </p>
        </div>
      </Card>

      {summary.isError && <EmptyState title="Could not generate summary" />}
      {report && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="text-center">
              <p className="text-xs uppercase text-ink-muted">Total pending</p>
              <p className="font-display text-2xl font-bold text-rust">
                {formatInr(report.totals.total_pending)}
              </p>
            </Card>
            <Card className="text-center">
              <p className="text-xs uppercase text-ink-muted">Total collected</p>
              <p className="font-display text-2xl font-bold text-success">
                {formatInr(report.totals.total_collected)}
              </p>
            </Card>
            <Card className="text-center">
              <p className="text-xs uppercase text-ink-muted">Tenants with balance</p>
              <p className="font-display text-2xl font-bold text-ink">
                {report.totals.with_balance_count}
              </p>
            </Card>
            <Card className="text-center">
              <p className="text-xs uppercase text-ink-muted">In this report</p>
              <p className="font-display text-2xl font-bold text-ink">{report.totals.tenant_count}</p>
            </Card>
          </div>

          {report.by_property.length > 1 && (
            <Card className="overflow-x-auto p-0">
              <div className="border-b border-line px-4 py-3 font-semibold text-ink">By property</div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper/80 text-xs font-bold uppercase text-ink-muted">
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Collected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {report.by_property.map((p) => (
                    <tr key={p.property_id}>
                      <td className="px-4 py-3 font-medium">{p.property_name}</td>
                      <td className="px-4 py-3 text-rust">{formatInr(p.pending_amount)}</td>
                      <td className="px-4 py-3 text-success">{formatInr(p.collected_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {!summary.isLoading && report.tenants.length === 0 && (
            <EmptyState
              title="No tenants match"
              description="Try changing property or balance filters."
            />
          )}

          {report.tenants.length > 0 && (
            <Card className="overflow-x-auto p-0">
              <div className="flex items-center gap-2 border-b border-line px-4 py-3">
                <FileText size={16} className="text-brand" />
                <span className="font-semibold text-ink">Tenant breakdown</span>
              </div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper/80 text-xs font-bold uppercase text-ink-muted">
                    <th className="px-4 py-3">Tenant</th>
                    <th className="px-4 py-3">Property · Room</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Collected</th>
                    <th className="px-4 py-3">Next rent</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {report.tenants.map((t) => (
                    <tr key={t.user_id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{t.full_name}</p>
                        <p className="text-xs text-ink-muted">{t.phone}</p>
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {t.active_stay ? (
                          <>
                            {t.active_stay.property_name} · {t.active_stay.room_number}
                            <Badge tone="neutral" className="ml-2">
                              {t.active_stay.status.replace(/_/g, ' ')}
                            </Badge>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-rust">
                        {t.pending_amount > 0 ? formatInr(t.pending_amount) : '—'}
                      </td>
                      <td className="px-4 py-3">{formatInr(t.collected_amount)}</td>
                      <td className="px-4 py-3">
                        {t.next_month_rent != null ? formatInr(t.next_month_rent) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/owner/tenants/${t.user_id}`}
                          className="text-sm font-semibold text-brand hover:underline"
                        >
                          Profile
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
