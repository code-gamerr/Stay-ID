import { Clock } from 'lucide-react';
import { cn } from '../../lib/cn';
import { formatTimeDisplay } from '../../lib/date-iso';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

type Props = {
  label?: string;
  value: string;
  onChange: (hhmm: string) => void;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  /** If set, times after this (HH:mm) are disabled when used with same-day checkout. */
  maxTime?: string;
  disabled?: boolean;
};

function parseParts(value: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return { hour: '12', minute: '00' };
  return { hour: match[1], minute: match[2] };
}

function isAfterMax(hour: string, minute: string, maxTime?: string) {
  if (!maxTime) return false;
  const candidate = `${hour}:${minute}`;
  return candidate.localeCompare(maxTime) > 0;
}

export function TimePicker({
  label,
  value,
  onChange,
  hint,
  error,
  required,
  className,
  maxTime,
  disabled,
}: Props) {
  const { hour, minute } = parseParts(value);
  const display = value ? formatTimeDisplay(value) : '';

  function setHour(h: string) {
    if (isAfterMax(h, minute, maxTime)) return;
    onChange(`${h}:${minute}`);
  }

  function setMinute(m: string) {
    if (isAfterMax(hour, m, maxTime)) return;
    onChange(`${hour}:${m}`);
  }

  return (
    <div className={className}>
      {label && (
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {label}
          {required && <span className="ml-0.5 text-rust">*</span>}
        </span>
      )}
      <div
        className={cn(
          'rounded-xl border bg-surface shadow-sm transition-all',
          error ? 'border-rust' : 'border-line',
          disabled && 'opacity-60',
        )}
      >
        <div className="flex items-center gap-2 border-b border-line/60 px-3 py-2">
          <Clock size={16} className="shrink-0 text-brand" />
          <span className="text-sm font-semibold text-ink">{display || 'Select time'}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 p-2">
          <label className="block">
            <span className="mb-1 block px-1 text-[10px] font-bold uppercase tracking-wide text-ink-faint">
              Hour
            </span>
            <select
              disabled={disabled}
              value={hour}
              onChange={(e) => setHour(e.target.value)}
              className="touch-input w-full rounded-lg border border-line/80 bg-paper/50 px-2 py-2 text-sm font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            >
              {HOURS.map((h) => {
                const n = Number(h);
                const am = n < 12;
                const h12 = n % 12 || 12;
                return (
                  <option key={h} value={h} disabled={isAfterMax(h, minute, maxTime)}>
                    {h12} {am ? 'AM' : 'PM'}
                  </option>
                );
              })}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block px-1 text-[10px] font-bold uppercase tracking-wide text-ink-faint">
              Minute
            </span>
            <select
              disabled={disabled}
              value={minute}
              onChange={(e) => setMinute(e.target.value)}
              className="touch-input w-full rounded-lg border border-line/80 bg-paper/50 px-2 py-2 text-sm font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            >
              {MINUTES.map((m) => (
                <option key={m} value={m} disabled={isAfterMax(hour, m, maxTime)}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {error && <span className="mt-1 block text-xs font-medium text-rust">{error}</span>}
      {hint && !error && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
    </div>
  );
}
