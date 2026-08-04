import { QrCode, Receipt, Wallet, CheckCircle2 } from 'lucide-react';
import type { RoomRow } from '../../../types/api';
import type { CheckinAdjustmentState } from '../../../lib/checkin-adjustment';
import type { CheckinBreakdownLine } from '../../../lib/checkin-breakdown';
import { chargeTypeLabel } from '../../../lib/checkin-breakdown';
import { CheckinPaymentAdjustment } from '../CheckinPaymentAdjustment';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { cn } from '../../../lib/cn';

type Props = {
  selectedRoom: RoomRow | undefined;
  lines: CheckinBreakdownLine[];
  adjustment: CheckinAdjustmentState;
  onAdjustmentChange: (v: CheckinAdjustmentState) => void;
  totals: { subtotal: number; delta: number; total: number; valid: boolean; error?: string };
  adjustmentKind: CheckinAdjustmentState['kind'];
  razorpayReady: boolean;
  razorpayWarning: boolean;
  error?: string;
  isGenerating: boolean;
  onBack: () => void;
  onGenerateQr: () => void;
};

export function CheckinAmountsStep({
  selectedRoom,
  lines,
  adjustment,
  onAdjustmentChange,
  totals,
  adjustmentKind,
  razorpayReady,
  razorpayWarning,
  error,
  isGenerating,
  onBack,
  onGenerateQr,
}: Props) {
  const isZeroCollect = totals.total <= 0 && totals.valid;

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-line/70 bg-gradient-to-br from-slate-50 via-white to-brand/5 px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <Receipt size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-tight text-ink">Payment breakdown</h3>
              <p className="mt-0.5 max-w-md text-sm text-ink-muted">
                Charges come from room settings. Adjust with a discount or extra fee if needed.
              </p>
            </div>
          </div>
          {selectedRoom && (
            <Badge tone="brand" className="shrink-0 normal-case tracking-normal">
              Room {selectedRoom.room_number}
            </Badge>
          )}
        </div>
      </div>

      <div className="space-y-6 p-6">
        {razorpayWarning && (
          <p className="rounded-2xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
            Razorpay is not configured. Add keys to .env or use SIGNUP_PAYMENT_MODE=mock for local
            testing.
          </p>
        )}

        <ul className="space-y-2">
          {lines.map((line) => (
            <li
              key={line.id}
              className="flex items-center justify-between gap-4 rounded-2xl border border-line/70 bg-white px-4 py-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="min-w-0">
                <p className="font-semibold text-ink">{chargeTypeLabel(line.paymentType)}</p>
                <p className="truncate text-sm text-ink-muted">{line.label}</p>
              </div>
              <p className="shrink-0 text-lg font-bold tabular-nums text-ink">
                ₹{(parseFloat(line.amount) || 0).toLocaleString('en-IN')}
              </p>
            </li>
          ))}
        </ul>

        <CheckinPaymentAdjustment value={adjustment} onChange={onAdjustmentChange} />

        {adjustmentKind !== 'none' && totals.delta !== 0 && (
          <div className="flex items-center justify-between rounded-2xl border border-dashed border-brand/25 bg-brand/5 px-4 py-3.5">
            <span className="font-medium text-ink">
              {adjustmentKind === 'discount' ? 'Discount applied' : 'Extra charge'}
            </span>
            <span
              className={cn(
                'text-lg font-bold tabular-nums',
                adjustmentKind === 'discount' ? 'text-success' : 'text-ink',
              )}
            >
              {adjustmentKind === 'discount' ? '−' : '+'}₹
              {Math.abs(totals.delta).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </span>
          </div>
        )}

        {totals.error && adjustmentKind !== 'none' && (
          <p className="text-sm text-rust">{totals.error}</p>
        )}

        <div className="rounded-2xl border border-line/70 bg-gradient-to-br from-paper to-white p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-sm text-ink-muted">
                <Wallet size={16} />
                Subtotal
                <span className="font-semibold tabular-nums text-ink">
                  ₹{totals.subtotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
              </p>
              <p className="text-2xl font-bold tabular-nums tracking-tight text-ink">
                ₹{totals.total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                <span className="ml-2 text-sm font-medium text-ink-muted">
                  {isZeroCollect ? 'waived — no payment due' : 'to collect'}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={onBack}>
                Back
              </Button>
              <Button
                className="gap-2"
                size="lg"
                disabled={
                  isGenerating ||
                  !totals.valid ||
                  (!isZeroCollect && (!razorpayReady || totals.total <= 0))
                }
                onClick={onGenerateQr}
              >
                {isZeroCollect ? <CheckCircle2 size={18} /> : <QrCode size={18} />}
                {isGenerating
                  ? isZeroCollect
                    ? 'Completing check-in…'
                    : 'Generating QR…'
                  : isZeroCollect
                    ? 'Complete check-in'
                    : 'Generate Razorpay QR'}
              </Button>
            </div>
          </div>
        </div>

        {error && <p className="text-sm text-rust">{error}</p>}
      </div>
    </Card>
  );
}
