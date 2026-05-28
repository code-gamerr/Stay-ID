import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { createPayment, fetchPayments, fetchStays, updatePayment } from '../../../api/queries';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

export function OwnerPaymentsPage() {
  const queryClient = useQueryClient();
  const { data: payments = [], isLoading, isError } = useQuery({
    queryKey: ['payments'],
    queryFn: () => fetchPayments(),
  });
  const { data: stays = [] } = useQuery({
    queryKey: ['stays-payment-options'],
    queryFn: () => fetchStays({ status: 'ACTIVE' }),
  });
  const [stayId, setStayId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentType, setPaymentType] = useState('RENT');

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
    mutationFn: (paymentId: string) => updatePayment(paymentId, { status: 'PAID', paidAt: new Date().toISOString() }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['payments'] }),
  });

  function onCreate(e: FormEvent) {
    e.preventDefault();
    addPayment.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Payments" description="Payment records from the stay ledger." />
      <Card>
        <form className="grid gap-3 sm:grid-cols-4" onSubmit={onCreate}>
          <select
            value={stayId}
            onChange={(e) => setStayId(e.target.value)}
            className="rounded-xl border border-line px-3 py-2 text-sm"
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
            className="rounded-xl border border-line px-3 py-2 text-sm"
          />
          <select
            value={paymentType}
            onChange={(e) => setPaymentType(e.target.value)}
            className="rounded-xl border border-line px-3 py-2 text-sm"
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
      </Card>
      {isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {isError && <EmptyState title="Could not load payments" />}
      {!isLoading && payments.length === 0 && (
        <EmptyState title="No payments" description="Payments appear when recorded against stays." />
      )}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-paper/80 text-xs font-bold uppercase text-ink-muted">
              <th className="px-4 py-3">Tenant</th>
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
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
                <td className="px-4 py-3">
                  <Badge tone={p.status === 'PAID' ? 'success' : 'warn'}>{p.status}</Badge>
                </td>
                <td className="px-4 py-3">
                  {p.status !== 'PAID' ? (
                    <Button size="sm" onClick={() => markPaid.mutate(p.payment_id)} disabled={markPaid.isPending}>
                      Mark paid
                    </Button>
                  ) : (
                    <span className="text-xs text-ink-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
