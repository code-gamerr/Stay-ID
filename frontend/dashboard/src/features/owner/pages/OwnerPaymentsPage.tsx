import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { MarkPaidModal, formatPaymentReference } from '../../../components/owner/MarkPaidModal';
import type { MarkPaidDetails } from '../../../components/owner/MarkPaidModal';
import { EmptyState } from '../../../components/ui/EmptyState';
import { createPayment, fetchPayments, fetchProperties, fetchStays, updatePayment } from '../../../api/queries';
import { getApiErrorMessage } from '../../../lib/api-errors';
import type { PaymentRow } from '../../../types/api';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

type PaidFilter = '' | 'paid' | 'unpaid' | 'partial' | 'overdue';

export function OwnerPaymentsPage() {
  const queryClient = useQueryClient();
  const [propertyFilter, setPropertyFilter] = useState('');
  const [paidFilter, setPaidFilter] = useState<PaidFilter>('');

  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });

  const { data: payments = [], isLoading, isError } = useQuery({
    queryKey: ['payments', propertyFilter, paidFilter],
    queryFn: () =>
      fetchPayments({
        propertyId: propertyFilter || undefined,
        paidStatus: paidFilter || undefined,
      }),
  });
  const { data: stays = [] } = useQuery({
    queryKey: ['stays-payment-options'],
    queryFn: () => fetchStays({ status: 'ACTIVE' }),
  });
  const [stayId, setStayId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentType, setPaymentType] = useState('RENT');
  const [markPaidPayment, setMarkPaidPayment] = useState<PaymentRow | null>(null);

  const addPayment = useMutation({
    mutationFn: () =>
      createPayment({
        stayId,
        amount: Number(amount),
        paymentType,
        status: 'PENDING',
      }),
    onSuccess: () => {
      setAmount('');
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });

  const markPaid = useMutation({
    mutationFn: ({ paymentId, details }: { paymentId: string; details: MarkPaidDetails }) =>
      updatePayment(paymentId, {
        amountReceived: details.amountReceived,
        paidAt: details.paidAt,
        reference: formatPaymentReference(details.method, details.transactionReference),
      }),
    onSuccess: () => {
      setMarkPaidPayment(null);
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });

  function onCreate(e: FormEvent) {
    e.preventDefault();
    addPayment.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Payments"
        description="Record invoices and mark stay ledger payments as received."
        action={
          <Link
            to="/owner/payment-summary"
            className="text-sm font-semibold text-brand hover:underline"
          >
            Payment summary →
          </Link>
        }
      />

      <form
        className="grid gap-3 rounded-2xl border border-line/80 bg-white p-4 shadow-card sm:grid-cols-4"
        onSubmit={onCreate}
      >
        <select
          value={stayId}
          onChange={(e) => setStayId(e.target.value)}
          className="rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm"
          required
        >
          <option value="">Select active stay</option>
          {stays.map((s) => (
            <option key={s.stay_id} value={s.stay_id}>
              {s.full_name} · {s.property_name} · Room {s.room_number}
            </option>
          ))}
        </select>
        <input
          required
          type="number"
          min={1}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount"
          className="rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm"
        />
        <select
          value={paymentType}
          onChange={(e) => setPaymentType(e.target.value)}
          className="rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm"
        >
          <option value="RENT">Rent</option>
          <option value="DEPOSIT">Deposit</option>
          <option value="UTILITY">Utility</option>
          <option value="PENALTY">Penalty</option>
        </select>
        <Button type="submit" disabled={addPayment.isPending || !stayId}>
          {addPayment.isPending ? 'Adding…' : 'Add invoice'}
        </Button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">Property</p>
          <select
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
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
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">Payment status</p>
          <select
            value={paidFilter}
            onChange={(e) => setPaidFilter(e.target.value as PaidFilter)}
            className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
          >
            <option value="">All</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partially paid</option>
            <option value="overdue">Overdue</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <div className="flex items-end sm:col-span-2">
          <p className="text-sm text-ink-muted">
            {isLoading
              ? 'Loading…'
              : payments.length === 0
                ? propertyFilter || paidFilter
                  ? 'No payments match the selected filters.'
                  : 'No payment records yet.'
                : `${payments.length} record${payments.length === 1 ? '' : 's'}${propertyFilter || paidFilter ? ' (filtered)' : ''}`}
          </p>
        </div>
      </div>

      {isError && <EmptyState title="Could not load payments" />}

      {!isLoading && !isError && payments.length > 0 && (
        <div className="table-scroll overflow-hidden rounded-2xl border border-line/80 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-paper/80 text-xs font-bold uppercase text-ink-muted">
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Total</th>
                <th className="hidden px-4 py-3 md:table-cell">Paid</th>
                <th className="px-4 py-3">Pending</th>
                <th className="px-4 py-3">Status</th>
                <th className="hidden px-4 py-3 sm:table-cell">Paid via</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {payments.map((p) => (
                <tr key={p.payment_id}>
                  <td className="px-4 py-3 font-medium">{p.tenant}</td>
                  <td className="px-4 py-3 text-ink-muted">
                    {p.property_name} · {p.room}
                  </td>
                  <td className="px-4 py-3">{p.payment_type}</td>
                  <td className="px-4 py-3 font-semibold">₹{p.amount.toLocaleString('en-IN')}</td>
                  <td className="hidden px-4 py-3 text-ink-muted md:table-cell">
                    ₹{p.paid_amount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    {p.pending_amount > 0 ? (
                      <span className="font-semibold text-rust">
                        ₹{p.pending_amount.toLocaleString('en-IN')}
                      </span>
                    ) : (
                      <span className="text-ink-muted">—</span>
                    )}
                    <p className="mt-0.5 text-xs text-ink-muted md:hidden">
                      Paid ₹{p.paid_amount.toLocaleString('en-IN')}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        p.status === 'PAID' ? 'success' : p.status === 'PARTIAL' ? 'warn' : 'warn'
                      }
                    >
                      {p.status === 'PAID'
                        ? 'Paid'
                        : p.status === 'PARTIAL'
                          ? 'Partial'
                          : p.status}
                    </Badge>
                    {p.reference && (
                      <p className="mt-1 text-xs text-ink-muted sm:hidden">{p.reference}</p>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-ink-muted sm:table-cell">
                    {p.reference ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    {p.pending_amount > 0 ? (
                      <Button
                        size="sm"
                        onClick={() => setMarkPaidPayment(p)}
                        disabled={markPaid.isPending}
                      >
                        {p.status === 'PARTIAL' ? 'Add payment' : 'Record payment'}
                      </Button>
                    ) : (
                      <span className="text-xs text-ink-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <MarkPaidModal
        open={Boolean(markPaidPayment)}
        payment={markPaidPayment}
        submitting={markPaid.isPending}
        error={
          markPaid.isError
            ? getApiErrorMessage(markPaid.error, 'Could not record payment.')
            : undefined
        }
        onClose={() => {
          if (!markPaid.isPending) setMarkPaidPayment(null);
        }}
        onConfirm={(details) => {
          if (markPaidPayment) {
            markPaid.mutate({ paymentId: markPaidPayment.payment_id, details });
          }
        }}
      />
    </div>
  );
}
