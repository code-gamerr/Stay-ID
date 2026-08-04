import { Input } from '../ui/Input';
import type { CheckinAdjustmentState } from '../../lib/checkin-adjustment';

type Props = {
  value: CheckinAdjustmentState;
  onChange: (next: CheckinAdjustmentState) => void;
};

export function CheckinPaymentAdjustment({ value, onChange }: Props) {
  function set<K extends keyof CheckinAdjustmentState>(key: K, val: CheckinAdjustmentState[K]) {
    onChange({ ...value, [key]: val });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-line/70 bg-gradient-to-br from-paper/50 to-white p-5">
      <div>
        <h4 className="text-sm font-bold text-ink">Payment adjustment</h4>
        <p className="mt-1 text-sm text-ink-muted">
          Optional discount or extra charge — reason required when adjusting.
        </p>
      </div>

      <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-line/80 bg-paper/80 p-1">
        {(
          [
            { id: 'none', label: 'Standard' },
            { id: 'discount', label: 'Discount' },
            { id: 'surcharge', label: 'Extra charge' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() =>
              onChange({
                kind: opt.id,
                percent: opt.id === 'discount' ? value.percent : '',
                extraAmount: opt.id === 'surcharge' ? value.extraAmount : '',
                reason: opt.id === 'none' ? '' : value.reason,
              })
            }
            className={
              value.kind === opt.id
                ? 'rounded-xl bg-white px-4 py-2 text-sm font-semibold text-brand shadow-sm'
                : 'rounded-xl px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:text-ink'
            }
          >
            {opt.label}
          </button>
        ))}
      </div>

      {value.kind === 'discount' && (
        <Input
          label="Discount (%)"
          type="number"
          min={0.01}
          max={100}
          step={0.5}
          placeholder="e.g. 10"
          value={value.percent}
          onChange={(e) => set('percent', e.target.value)}
          required
        />
      )}

      {value.kind === 'surcharge' && (
        <Input
          label="Extra amount (₹)"
          type="number"
          min={1}
          step={1}
          placeholder="e.g. 500"
          value={value.extraAmount}
          onChange={(e) => set('extraAmount', e.target.value)}
          required
        />
      )}

      {value.kind !== 'none' && (
        <Input
          label="Reason"
          placeholder="e.g. Early payment, cleaning fee, festival offer"
          value={value.reason}
          onChange={(e) => set('reason', e.target.value)}
          required
        />
      )}
    </div>
  );
}
