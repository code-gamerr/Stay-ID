import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  confirmMockTenantPayment,
  createTenantPaymentQr,
  fetchTenantPaymentReceipt,
  fetchTenantPaymentStatus,
  fetchTenantPayments,
} from '../../api/queries';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { getApiErrorMessage } from '../../lib/api';

function formatDate(value?: string | null) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function TenantPaymentsPage() {
  const queryClient = useQueryClient();
  const payments = useQuery({ queryKey: ['tenant-payments'], queryFn: fetchTenantPayments });
  const [activePaymentId, setActivePaymentId] = useState<string>();
  const [qrUrl, setQrUrl] = useState<string | null>();
  const [qrMock, setQrMock] = useState(false);
  const [error, setError] = useState<string>();
  const [receiptId, setReceiptId] = useState<string>();

  const receipt = useQuery({
    queryKey: ['tenant-receipt', receiptId],
    queryFn: () => fetchTenantPaymentReceipt(receiptId!),
    enabled: Boolean(receiptId),
  });

  const payQr = useMutation({
    mutationFn: createTenantPaymentQr,
    onSuccess: (data) => {
      setActivePaymentId(data.payment_id);
      setQrUrl(data.image_url);
      setQrMock(data.mock);
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Could not create payment QR.')),
  });

  const pollStatus = useMutation({
    mutationFn: fetchTenantPaymentStatus,
    onSuccess: (data) => {
      if (data.paid) {
        setActivePaymentId(undefined);
        setQrUrl(undefined);
        void queryClient.invalidateQueries({ queryKey: ['tenant-payments'] });
        void queryClient.invalidateQueries({ queryKey: ['tenant-me'] });
      }
    },
  });

  const mockPay = useMutation({
    mutationFn: confirmMockTenantPayment,
    onSuccess: () => {
      setActivePaymentId(undefined);
      setQrUrl(undefined);
      void queryClient.invalidateQueries({ queryKey: ['tenant-payments'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-me'] });
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Mock payment failed.')),
  });

  if (payments.isLoading) return <p className="text-sm text-ink-muted">Loading payments…</p>;

  const dueItems = payments.data?.current_balance.items ?? [];
  const history = payments.data?.payment_history ?? [];
  const totals = payments.data?.totals;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-ink">Payments</h1>
        <p className="text-sm text-ink-muted">Pay rent and view payment history across all stays.</p>
      </div>

      {totals ? (
        <Card className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs font-bold uppercase text-ink-muted">Total paid</p>
            <p className="font-display text-xl font-bold text-ink">
              ₹{totals.total_paid.toLocaleString('en-IN')}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-ink-muted">Pending</p>
            <p className="font-display text-xl font-bold text-rust">
              ₹{totals.total_pending.toLocaleString('en-IN')}
            </p>
          </div>
        </Card>
      ) : null}

      {dueItems.length ? (
        <Card className="space-y-3">
          <p className="text-xs font-bold uppercase text-ink-muted">Due now</p>
          {dueItems.map((item) => (
            <div
              key={item.payment_id}
              className="flex items-center justify-between gap-3 border-t border-line pt-3 first:border-0 first:pt-0"
            >
              <div>
                <p className="font-semibold text-ink">{item.reason}</p>
                <p className="text-sm text-rust">₹{item.pending_amount.toLocaleString('en-IN')} pending</p>
              </div>
              <Button
                className="shrink-0 px-3 py-2 text-xs"
                disabled={payQr.isPending}
                onClick={() => payQr.mutate(item.payment_id)}
              >
                Pay
              </Button>
            </div>
          ))}
        </Card>
      ) : (
        <Card>
          <p className="text-sm text-ink-muted">No pending payments right now.</p>
        </Card>
      )}

      {activePaymentId ? (
        <Card className="space-y-3 text-center">
          <p className="text-sm font-semibold text-ink">Scan to pay with UPI</p>
          {qrUrl ? (
            <img src={qrUrl} alt="UPI QR code" className="mx-auto h-48 w-48 rounded-xl border border-line" />
          ) : (
            <div className="mx-auto flex h-48 w-48 items-center justify-center rounded-xl border border-dashed border-line bg-paper text-xs text-ink-muted">
              {qrMock ? 'Mock payment mode' : 'QR loading…'}
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" onClick={() => pollStatus.mutate(activePaymentId)}>
              I paid — check status
            </Button>
            {qrMock ? (
              <Button onClick={() => mockPay.mutate(activePaymentId)}>Confirm mock payment</Button>
            ) : null}
          </div>
        </Card>
      ) : null}

      <Card>
        <p className="text-xs font-bold uppercase text-ink-muted">Payment history</p>
        <ul className="mt-3 space-y-3">
          {history.length ? (
            history.map((p) => (
              <li key={p.payment_id} className="border-t border-line pt-3 first:border-0 first:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{p.reason}</p>
                    {p.property_name ? (
                      <p className="text-xs text-ink-muted">{p.property_name}</p>
                    ) : null}
                    <p className="text-xs text-ink-faint">
                      {formatDate(p.recorded_at ?? p.due_at)} · {p.status}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-semibold text-ink">
                      ₹{p.paid_amount.toLocaleString('en-IN')}
                      {p.pending_amount > 0 ? (
                        <span className="block text-xs font-normal text-rust">
                          ₹{p.pending_amount.toLocaleString('en-IN')} due
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-ink-faint">of ₹{p.total_amount.toLocaleString('en-IN')}</p>
                    {p.status === 'PAID' || p.paid_amount > 0 ? (
                      <button
                        type="button"
                        className="mt-1 text-xs font-semibold text-brand"
                        onClick={() => setReceiptId(p.payment_id)}
                      >
                        Receipt
                      </button>
                    ) : null}
                  </div>
                </div>
              </li>
            ))
          ) : (
            <li className="text-sm text-ink-muted">No payments recorded yet.</li>
          )}
        </ul>
      </Card>

      {receipt.data ? (
        <Card className="space-y-2 border-brand/25">
          <p className="text-xs font-bold uppercase text-ink-muted">Payment receipt</p>
          <p className="font-semibold text-ink">{receipt.data.receipt_number}</p>
          <p className="text-sm text-ink-muted">
            {receipt.data.payment_type} · {receipt.data.property_name} · Room {receipt.data.room_number}
          </p>
          <p className="text-lg font-bold text-ink">
            ₹{receipt.data.paid_amount.toLocaleString('en-IN')} paid
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setReceiptId(undefined)}>
              Close
            </Button>
            <Button onClick={() => window.print()}>Print</Button>
          </div>
        </Card>
      ) : null}

      {error ? <p className="text-sm text-rust">{error}</p> : null}
    </div>
  );
}
