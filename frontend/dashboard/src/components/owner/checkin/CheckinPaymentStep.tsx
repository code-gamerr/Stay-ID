import { motion } from 'framer-motion';
import { CheckCircle2, QrCode, Sparkles } from 'lucide-react';
import type { CheckinQrSession } from '../../../api/queries';
import type { CheckinPaymentStatus } from '../../../api/queries';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { cn } from '../../../lib/cn';

type Props = {
  qrSession: CheckinQrSession;
  qrImageSrc: string | null;
  paymentStatus: CheckinPaymentStatus | undefined;
  statusLoading: boolean;
  error?: string;
  cancelPending: boolean;
  activatePending: boolean;
  onBackToAmounts: () => void;
  onChangeRoom: () => void;
  onConfirmCash: () => void;
  onComplete: () => void;
};

export function CheckinPaymentStep({
  qrSession,
  qrImageSrc,
  paymentStatus,
  statusLoading,
  error,
  cancelPending,
  activatePending,
  onBackToAmounts,
  onChangeRoom,
  onConfirmCash,
  onComplete,
}: Props) {
  const paid = paymentStatus?.paid ?? false;

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-line/70 bg-gradient-to-br from-brand/8 via-white to-emerald-50/50 px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <QrCode size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-tight text-ink">Collect payment</h3>
              <p className="text-sm text-ink-muted">Scan UPI QR or confirm cash, then complete check-in.</p>
            </div>
          </div>
          {paid ? (
            <Badge tone="success" className="gap-1 normal-case tracking-normal">
              <CheckCircle2 size={14} />
              Paid
            </Badge>
          ) : (
            <Badge tone="warn" className="normal-case tracking-normal">
              Awaiting payment
            </Badge>
          )}
        </div>
      </div>

      <div className="grid gap-8 p-6 lg:grid-cols-[minmax(0,280px)_1fr] lg:items-start">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-full max-w-[280px]">
            {qrSession.mock ? (
              <div className="flex aspect-square w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-line/80 bg-paper/80 p-6 text-center">
                <QrCode size={48} className="mb-3 text-ink-faint" />
                <p className="text-sm font-medium text-ink-muted">Mock mode</p>
                <p className="mt-1 text-xs text-ink-faint">Use cash confirmation below</p>
              </div>
            ) : qrImageSrc ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="overflow-hidden rounded-3xl border border-line/70 bg-white p-3 shadow-lg shadow-brand/5"
              >
                <img
                  src={qrImageSrc}
                  alt="UPI payment QR"
                  className="aspect-square w-full rounded-2xl"
                />
              </motion.div>
            ) : (
              <div className="aspect-square w-full rounded-3xl border border-line bg-paper animate-pulse" />
            )}
            {!qrSession.mock && qrSession.image_url && (
              <a
                href={qrSession.image_url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 block text-center text-xs font-semibold text-brand hover:underline"
              >
                Open payment link
              </a>
            )}
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold tabular-nums tracking-tight text-ink">
              ₹{qrSession.total_inr.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              {paid ? (
                <span className="inline-flex items-center gap-1 text-success">
                  <Sparkles size={14} />
                  Ready to complete check-in
                </span>
              ) : (
                'Ask tenant to scan and pay via UPI'
              )}
            </p>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Breakdown</p>
          <ul className="space-y-2">
            {qrSession.breakdown.map((line) => (
              <li
                key={`${line.payment_type}-${line.label}`}
                className="flex justify-between gap-3 rounded-xl border border-line/60 bg-white px-4 py-3 text-sm"
              >
                <span className="text-ink">{line.label}</span>
                <span
                  className={cn(
                    'shrink-0 font-semibold tabular-nums',
                    line.is_deduction && 'text-success',
                  )}
                >
                  {line.is_deduction ? '−' : ''}₹{line.amount.toLocaleString('en-IN')}
                </span>
              </li>
            ))}
          </ul>
          {qrSession.subtotal_inr != null && qrSession.subtotal_inr !== qrSession.total_inr && (
            <p className="text-xs text-ink-muted">
              Subtotal ₹{qrSession.subtotal_inr.toLocaleString('en-IN')} → Total ₹
              {qrSession.total_inr.toLocaleString('en-IN')}
            </p>
          )}
          {statusLoading && !paid && (
            <p className="text-sm text-ink-muted animate-pulse">Checking payment status…</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-line/70 bg-paper/40 px-6 py-5">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={cancelPending} onClick={onBackToAmounts}>
            Back to amounts
          </Button>
          <Button variant="ghost" disabled={cancelPending} onClick={onChangeRoom}>
            Change room
          </Button>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" disabled={activatePending} onClick={onConfirmCash}>
            Confirm cash received
          </Button>
          <Button
            size="lg"
            disabled={activatePending || (!qrSession.mock && !paid)}
            onClick={onComplete}
          >
            {activatePending ? 'Completing…' : 'Complete check-in'}
          </Button>
        </div>
        {error && <p className="text-sm text-rust">{error}</p>}
      </div>
    </Card>
  );
}
