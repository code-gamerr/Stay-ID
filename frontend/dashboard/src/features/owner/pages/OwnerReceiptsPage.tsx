import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchPayments } from '../../../api/queries';

export function OwnerReceiptsPage() {
  const { data: payments = [], isLoading, isError } = useQuery({
    queryKey: ['payments', 'receipts'],
    queryFn: () => fetchPayments({ paidStatus: 'paid' }),
  });

  const receipts = payments.filter((p) => p.status === 'PAID' || p.status === 'PARTIAL');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Receipts"
        description="Payment receipts from your ledger — generated from recorded collections."
      />
      {isLoading && <p className="text-sm text-ink-muted">Loading receipts…</p>}
      {isError && <EmptyState title="Could not load receipts" />}
      {!isLoading && !receipts.length && (
        <EmptyState
          title="No receipts yet"
          description="Receipts appear when rent or deposits are marked paid on the Payments page."
        />
      )}
      {receipts.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-paper/80 text-xs font-bold uppercase text-ink-muted">
                <th className="px-4 py-3">Receipt #</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {receipts.map((p) => (
                <tr key={p.payment_id}>
                  <td className="px-4 py-3 font-mono text-xs">
                    SID-{p.payment_id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-4 py-3">{p.tenant ?? '—'}</td>
                  <td className="px-4 py-3">{p.payment_type.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 tabular-nums">
                    ₹{(p.paid_amount ?? p.amount).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
                    {p.paid_at ? new Date(p.paid_at).toLocaleDateString('en-IN') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <p className="text-center text-sm text-ink-muted">
        PDF export is planned —{' '}
        <Link to="/owner/payments" className="font-semibold text-brand hover:underline">
          record payments here
        </Link>
      </p>
    </div>
  );
}
