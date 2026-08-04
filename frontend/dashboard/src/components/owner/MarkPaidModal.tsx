import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, X } from 'lucide-react';
import type { PaymentRow } from '../../types/api';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';
import { ease } from '../motion/motion';

export type MarkPaidDetails = {
  method: string;
  transactionReference?: string;
  paidAt: string;
  amountReceived: number;
  paymentMode: 'full' | 'partial';
};

const PAYMENT_METHODS = [
  { value: 'UPI', label: 'UPI' },
  { value: 'DEBIT_CARD', label: 'Debit card' },
  { value: 'CREDIT_CARD', label: 'Credit card' },
  { value: 'CASH', label: 'Cash' },
  { value: 'DD', label: 'Demand draft (DD)' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'OTHER', label: 'Other' },
] as const;

export function formatPaymentReference(method: string, transactionReference?: string): string {
  const label = PAYMENT_METHODS.find((m) => m.value === method)?.label ?? method;
  const ref = transactionReference?.trim();
  return ref ? `${label} · ${ref}` : label;
}

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function formatInr(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

type Props = {
  open: boolean;
  payment: PaymentRow | null;
  submitting?: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: (details: MarkPaidDetails) => void;
};

export function MarkPaidModal({ open, payment, submitting, error, onClose, onConfirm }: Props) {
  const [method, setMethod] = useState<string>('UPI');
  const [transactionReference, setTransactionReference] = useState('');
  const [paidAt, setPaidAt] = useState(todayInputValue());
  const [paymentMode, setPaymentMode] = useState<'full' | 'partial'>('full');
  const [partialAmount, setPartialAmount] = useState('');
  const [formError, setFormError] = useState<string>();

  const pending = payment?.pending_amount ?? 0;
  const paidSoFar = payment?.paid_amount ?? 0;
  const total = payment?.amount ?? 0;

  const amountReceived = useMemo(() => {
    if (paymentMode === 'full') return pending;
    const n = Number(partialAmount);
    return Number.isFinite(n) ? n : 0;
  }, [paymentMode, partialAmount, pending]);

  useEffect(() => {
    if (!open || !payment) return;
    setMethod('UPI');
    setTransactionReference('');
    setPaidAt(todayInputValue());
    setPaymentMode('full');
    setPartialAmount('');
    setFormError(undefined);
  }, [open, payment?.payment_id]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!method) {
      setFormError('Select how the tenant paid.');
      return;
    }
    if (
      (method === 'UPI' ||
        method === 'BANK_TRANSFER' ||
        method === 'DEBIT_CARD' ||
        method === 'CREDIT_CARD') &&
      !transactionReference.trim()
    ) {
      setFormError('Add a transaction ID or reference for this payment method.');
      return;
    }
    if (amountReceived <= 0) {
      setFormError('Enter an amount greater than zero.');
      return;
    }
    if (amountReceived > pending + 0.001) {
      setFormError(`Amount cannot exceed pending balance (${formatInr(pending)}).`);
      return;
    }
    setFormError(undefined);
    onConfirm({
      method,
      transactionReference: transactionReference.trim() || undefined,
      paidAt: new Date(`${paidAt}T12:00:00`).toISOString(),
      amountReceived,
      paymentMode: amountReceived >= pending - 0.001 ? 'full' : 'partial',
    });
  }

  const willBeFullyPaid = amountReceived >= pending - 0.001 && amountReceived > 0;

  return (
    <AnimatePresence>
      {open && payment && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mark-paid-title"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/55 backdrop-blur-sm"
            aria-label="Close"
            onClick={onClose}
          />
          <motion.div
            className="relative z-10 max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-line bg-white p-6 shadow-2xl sm:rounded-3xl"
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.3, ease }}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full p-2 text-ink-muted hover:bg-paper"
            >
              <X size={18} />
            </button>

            <h2 id="mark-paid-title" className="font-display pr-10 text-lg font-bold text-ink">
              Record payment
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              <strong className="text-ink">{payment.tenant}</strong> · {payment.payment_type}
            </p>
            <p className="text-xs text-ink-faint">
              {payment.property_name} · Room {payment.room}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-line/80 bg-paper/50 p-3 text-center text-xs">
              <div>
                <p className="font-bold uppercase tracking-wide text-ink-muted">Total</p>
                <p className="mt-1 font-semibold text-ink">{formatInr(total)}</p>
              </div>
              <div>
                <p className="font-bold uppercase tracking-wide text-ink-muted">Paid</p>
                <p className="mt-1 font-semibold text-success">{formatInr(paidSoFar)}</p>
              </div>
              <div>
                <p className="font-bold uppercase tracking-wide text-ink-muted">Pending</p>
                <p className="mt-1 font-semibold text-rust">{formatInr(pending)}</p>
              </div>
            </div>

            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold text-ink">Payment type</legend>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMode('full');
                      setFormError(undefined);
                    }}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-sm font-semibold transition',
                      paymentMode === 'full'
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-line text-ink-muted hover:border-brand/40',
                    )}
                  >
                    Pay full ({formatInr(pending)})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMode('partial');
                      setFormError(undefined);
                    }}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-sm font-semibold transition',
                      paymentMode === 'partial'
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-line text-ink-muted hover:border-brand/40',
                    )}
                  >
                    Partial payment
                  </button>
                </div>
              </fieldset>

              {paymentMode === 'partial' && (
                <label className="block text-sm">
                  <span className="mb-1.5 block font-semibold text-ink">Amount received now *</span>
                  <input
                    type="number"
                    min={1}
                    max={pending}
                    step={1}
                    value={partialAmount}
                    onChange={(e) => setPartialAmount(e.target.value)}
                    placeholder={`Up to ${pending}`}
                    className="touch-input w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    required
                  />
                  <p className="mt-1 text-xs text-ink-muted">
                    After this payment, pending will be{' '}
                    <strong>{formatInr(Math.max(0, pending - amountReceived))}</strong>
                  </p>
                </label>
              )}

              {willBeFullyPaid && (
                <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 size={18} className="shrink-0" />
                  This payment clears the full balance.
                </p>
              )}

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-ink">How did they pay? *</span>
                <select
                  value={method}
                  onChange={(e) => {
                    setMethod(e.target.value);
                    setFormError(undefined);
                  }}
                  className="touch-input w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                  required
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-ink">
                  {method === 'UPI'
                    ? 'UPI transaction ID / UTR'
                    : method === 'BANK_TRANSFER'
                      ? 'Bank reference / UTR'
                      : 'Reference (optional)'}
                  {(method === 'UPI' || method === 'BANK_TRANSFER') && ' *'}
                </span>
                <input
                  value={transactionReference}
                  onChange={(e) => setTransactionReference(e.target.value)}
                  placeholder={
                    method === 'UPI'
                      ? 'e.g. 123456789012'
                      : method === 'CASH'
                        ? 'Receipt no. (optional)'
                        : 'Transaction or receipt reference'
                  }
                  className="touch-input w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-ink">Payment date</span>
                <input
                  type="date"
                  value={paidAt}
                  onChange={(e) => setPaidAt(e.target.value)}
                  max={todayInputValue()}
                  className="touch-input w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                  required
                />
              </label>

              {(formError || error) && (
                <p className="text-sm text-rust">{formError ?? error}</p>
              )}

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting
                    ? 'Saving…'
                    : willBeFullyPaid
                      ? `Record ${formatInr(amountReceived)} · mark paid`
                      : `Record ${formatInr(amountReceived)}`}
                </Button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
