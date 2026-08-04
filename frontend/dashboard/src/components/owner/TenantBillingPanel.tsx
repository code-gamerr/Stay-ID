import { Calendar, Download, IndianRupee, Receipt } from 'lucide-react';
import type { TenantPaymentSummary } from '../../types/tenantBilling';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { downloadCsv } from '../../lib/download-csv';

function formatInr(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function statusTone(status: string): 'success' | 'warn' | 'neutral' {
  if (status === 'PAID') return 'success';
  if (status === 'PARTIAL') return 'warn';
  return 'warn';
}

function statusLabel(status: string) {
  if (status === 'PAID') return 'Paid in full';
  if (status === 'PARTIAL') return 'Partially paid';
  if (status === 'PENDING') return 'Pending';
  return status.replace(/_/g, ' ');
}

export function TenantBillingPanel({ summary }: { summary: TenantPaymentSummary }) {
  const { next_month, current_balance, payment_history, active_stay } = summary;
  const paidRecords = payment_history.filter((p) => p.paid_amount > 0);

  function downloadSummary() {
    downloadCsv(
      `tenant-payment-${summary.full_name.replace(/\s+/g, '-').toLowerCase()}.csv`,
      ['Type', 'Property', 'Paid (₹)', 'Pending (₹)', 'Status', 'Paid on', 'Reference'],
      payment_history.map((p) => [
        p.reason,
        p.property_name,
        String(p.paid_amount),
        String(p.pending_amount),
        p.status,
        p.paid_at ? formatDate(p.paid_at) : '—',
        p.reference ?? '—',
      ]),
    );
  }

  return (
    <Card className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-ink">Rent & payments</h3>
          <p className="mt-1 text-sm text-ink-muted">
            Next month&apos;s rent and what this tenant has paid at your properties.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={downloadSummary}>
          <Download size={14} />
          Download summary
        </Button>
      </div>

      {next_month ? (
        <div className="rounded-xl border-2 border-brand/25 bg-brand-soft/40 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand">Due next month</p>
              <p className="mt-1 font-display text-2xl font-bold text-ink">
                {formatInr(next_month.amount)}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {next_month.period_label} rent
                {active_stay ? (
                  <>
                    {' '}
                    · {active_stay.property_name}, Room {active_stay.room_number}
                  </>
                ) : null}
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-ink-muted">
              <Calendar size={16} className="shrink-0 text-brand" />
              <span>
                Due by <strong className="text-ink">{formatDate(next_month.due_date)}</strong>
              </span>
            </div>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-line/80 bg-paper/50 px-4 py-3 text-sm text-ink-muted">
          {summary.has_active_stay
            ? 'No monthly rent is set on the current room. Update room rent under Property → Rooms.'
            : 'No active stay at your property — next month rent is not applicable.'}
        </p>
      )}

      {current_balance.total_pending > 0 && (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <IndianRupee size={16} />
            Current balance due: {formatInr(current_balance.total_pending)}
          </p>
          <ul className="mt-2 space-y-1 text-sm text-ink-muted">
            {current_balance.items.map((item) => (
              <li key={item.payment_id}>
                {item.reason} — {formatInr(item.pending_amount)} pending
                {item.due_at ? ` (due ${formatDate(item.due_at)})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
          <Receipt size={16} className="text-brand" />
          Payment history (what they paid & why)
        </p>
        {paidRecords.length === 0 ? (
          <EmptyState
            className="py-6"
            title="No payments recorded yet"
            description="Payments appear here when you record rent, deposit, or other charges on the Payments page."
          />
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line/80">
            {paidRecords.map((p) => (
              <li key={p.payment_id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{p.reason}</p>
                  <p className="text-xs text-ink-muted">
                    {p.property_name}
                    {p.reference ? ` · ${p.reference}` : ''}
                  </p>
                  {p.paid_at && (
                    <p className="mt-0.5 text-xs text-ink-faint">Paid on {formatDate(p.paid_at)}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span className="text-sm font-bold text-ink">
                    {formatInr(p.paid_amount)}
                    {p.pending_amount > 0 && (
                      <span className="font-normal text-rust">
                        {' '}
                        / {formatInr(p.total_amount)} ({formatInr(p.pending_amount)} left)
                      </span>
                    )}
                  </span>
                  <Badge tone={statusTone(p.status)}>{statusLabel(p.status)}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
