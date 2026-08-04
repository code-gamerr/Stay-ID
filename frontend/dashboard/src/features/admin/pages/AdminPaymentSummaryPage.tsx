import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { fetchAdminOwners, fetchAdminPaymentSummary } from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { downloadCsv } from '../../../lib/download-csv';
import { printPage } from '../../../lib/print-pdf';
import type { OwnerPaymentSummaryReport } from '../../../types/ownerPaymentSummary';

type BalanceFilter = '' | 'with_due' | 'paid_up';

function formatInr(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

function exportCsv(report: OwnerPaymentSummaryReport) {
  downloadCsv(
    `admin-payment-summary-${new Date().toISOString().slice(0, 10)}.csv`,
    ['Tenant', 'Phone', 'Property', 'Room', 'Pending (₹)', 'Collected (₹)'],
    report.tenants.map((t) => [
      t.full_name,
      t.phone,
      t.active_stay?.property_name ?? '—',
      t.active_stay?.room_number ?? '—',
      String(t.pending_amount),
      String(t.collected_amount),
    ]),
  );
}

export function AdminPaymentSummaryPage() {
  const [ownerId, setOwnerId] = useState('');
  const [balance, setBalance] = useState<BalanceFilter>('');

  const owners = useQuery({ queryKey: ['admin-owners'], queryFn: fetchAdminOwners });

  const summary = useQuery({
    queryKey: ['admin-payment-summary', ownerId, balance],
    queryFn: () =>
      fetchAdminPaymentSummary({
        ownerId: ownerId || undefined,
        balance: balance || undefined,
      }),
  });

  const report = summary.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Payment summary"
        description="Platform-wide tenant balances. Filter by PG owner to narrow the report."
        action={
          report && report.tenants.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => exportCsv(report)}>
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

      <Card className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase text-ink-muted">PG owner</p>
          <select
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
          >
            <option value="">All owners</option>
            {(owners.data ?? []).map((o) => (
              <option key={o.owner_id} value={o.owner_id}>
                {o.business_name || o.full_name}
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
            <option value="paid_up">Paid up</option>
          </select>
        </div>
      </Card>

      {summary.isLoading && <p className="text-sm text-ink-muted">Generating…</p>}
      {summary.isError && <EmptyState title="Could not load summary" />}

      {report && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="text-center">
              <p className="text-xs uppercase text-ink-muted">Pending</p>
              <p className="font-display text-2xl font-bold text-rust">
                {formatInr(report.totals.total_pending)}
              </p>
            </Card>
            <Card className="text-center">
              <p className="text-xs uppercase text-ink-muted">Collected</p>
              <p className="font-display text-2xl font-bold text-success">
                {formatInr(report.totals.total_collected)}
              </p>
            </Card>
            <Card className="text-center">
              <p className="text-xs uppercase text-ink-muted">Tenants</p>
              <p className="font-display text-2xl font-bold text-ink">{report.totals.tenant_count}</p>
            </Card>
          </div>

          {report.tenants.length === 0 ? (
            <EmptyState title="No matching tenants" />
          ) : (
            <Card className="overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper/80 text-xs font-bold uppercase text-ink-muted">
                    <th className="px-4 py-3">Tenant</th>
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Collected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {report.tenants.map((t) => (
                    <tr key={t.user_id}>
                      <td className="px-4 py-3 font-medium">{t.full_name}</td>
                      <td className="px-4 py-3 text-ink-muted">
                        {t.active_stay?.property_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-rust">
                        {t.pending_amount > 0 ? formatInr(t.pending_amount) : '—'}
                      </td>
                      <td className="px-4 py-3">{formatInr(t.collected_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}

      <p className="text-sm text-ink-muted">
        Owners view their own summary at{' '}
        <code className="rounded bg-paper px-1.5 py-0.5 text-xs text-ink">/owner/payment-summary</code>{' '}
        in the owner dashboard.
      </p>
    </div>
  );
}
