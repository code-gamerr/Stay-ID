import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  formatDisplayDate,
  isIsoInRange,
  parseIsoDate,
  todayIso,
  toIsoDate,
} from '../../lib/date-iso';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const PANEL_MIN_WIDTH = 288;
const PANEL_HEIGHT_ESTIMATE = 340;

type Props = {
  label?: string;
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
};

function monthLabel(year: number, month: number) {
  return new Date(year, month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function isDisabled(iso: string, min?: string, max?: string) {
  return !isIsoInRange(iso, min, max);
}

type PanelPos = { top: number; left: number; width: number };

function computePanelPos(anchor: DOMRect): PanelPos {
  const width = Math.max(anchor.width, PANEL_MIN_WIDTH);
  let left = anchor.left;
  if (left + width > window.innerWidth - 12) {
    left = Math.max(12, window.innerWidth - width - 12);
  }
  const spaceBelow = window.innerHeight - anchor.bottom - 8;
  const openAbove = spaceBelow < PANEL_HEIGHT_ESTIMATE && anchor.top > PANEL_HEIGHT_ESTIMATE;
  const top = openAbove ? anchor.top - PANEL_HEIGHT_ESTIMATE - 6 : anchor.bottom + 6;
  return { top: Math.max(8, top), left, width };
}

export function DatePicker({
  label,
  value,
  onChange,
  min,
  max,
  placeholder = 'Select date',
  hint,
  error,
  required,
  className,
}: Props) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [panelPos, setPanelPos] = useState<PanelPos | null>(null);

  const initial = parseIsoDate(value) ?? parseIsoDate(max ?? '') ?? new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const outOfRange = Boolean(value && !isIsoInRange(value, min, max));

  function updatePanelPos() {
    const el = triggerRef.current;
    if (!el) return;
    setPanelPos(computePanelPos(el.getBoundingClientRect()));
  }

  useLayoutEffect(() => {
    if (!open) return;
    updatePanelPos();
    window.addEventListener('resize', updatePanelPos);
    window.addEventListener('scroll', updatePanelPos, true);
    return () => {
      window.removeEventListener('resize', updatePanelPos);
      window.removeEventListener('scroll', updatePanelPos, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const selected = parseIsoDate(value) ?? parseIsoDate(max ?? '') ?? parseIsoDate(min ?? '');
    if (selected) {
      setViewYear(selected.getFullYear());
      setViewMonth(selected.getMonth());
    }
  }, [open, value, min, max]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
    const items: { iso: string; day: number; outside: boolean; key: string }[] = [];

    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - firstDay + 1;
      const d = new Date(viewYear, viewMonth, dayNum);
      items.push({
        iso: toIsoDate(d),
        day: d.getDate(),
        outside: dayNum < 1 || dayNum > daysInMonth,
        key: `${viewYear}-${viewMonth}-${i}`,
      });
    }
    return items;
  }, [viewYear, viewMonth]);

  function shiftMonth(delta: number) {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }

  function selectDay(iso: string) {
    if (isDisabled(iso, min, max)) return;
    onChange(iso);
    setOpen(false);
  }

  const display = value ? formatDisplayDate(value) : '';

  const panel =
    open && panelPos ? (
      <div
        ref={panelRef}
        role="dialog"
        aria-label={label ?? 'Choose date'}
        style={{
          position: 'fixed',
          top: panelPos.top,
          left: panelPos.left,
          width: panelPos.width,
          zIndex: 9999,
        }}
        className="overflow-hidden rounded-2xl border border-line/80 bg-surface shadow-2xl shadow-slate-900/15"
      >
        <div className="flex items-center justify-between border-b border-line/70 bg-gradient-to-r from-brand/5 to-white px-3 py-2.5">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-paper hover:text-ink"
          >
            <ChevronLeft size={18} />
          </button>
          <p className="text-sm font-bold text-ink">{monthLabel(viewYear, viewMonth)}</p>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-paper hover:text-ink"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-0.5 px-2 pt-2 text-center">
          {WEEKDAYS.map((d) => (
            <span
              key={d}
              className="py-1 text-[10px] font-bold uppercase tracking-wide text-ink-faint"
            >
              {d}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 p-2 pb-3">
          {cells.map((cell) => {
            const selected = value === cell.iso;
            const today = cell.iso === todayIso();
            const disabled = isDisabled(cell.iso, min, max);
            return (
              <button
                key={cell.key}
                type="button"
                disabled={disabled}
                onClick={() => selectDay(cell.iso)}
                className={cn(
                  'mx-auto flex h-9 w-9 items-center justify-center rounded-xl text-sm font-medium transition-all',
                  cell.outside && 'text-ink-faint/60',
                  !cell.outside && !disabled && 'text-ink hover:bg-brand/10',
                  selected && 'bg-brand text-white shadow-md shadow-brand/25 hover:bg-brand',
                  today && !selected && !disabled && 'font-bold ring-2 ring-brand/35',
                  disabled && 'cursor-not-allowed opacity-25',
                )}
              >
                {cell.day}
              </button>
            );
          })}
        </div>

        <div className="flex justify-between border-t border-line/70 bg-paper/50 px-3 py-2.5">
          {!required ? (
            <button
              type="button"
              className="text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
            >
              Clear
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="rounded-lg bg-brand/10 px-3 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand/15"
            onClick={() => {
              const t = todayIso();
              if (!isDisabled(t, min, max)) {
                onChange(t);
                setViewYear(new Date().getFullYear());
                setViewMonth(new Date().getMonth());
                setOpen(false);
              }
            }}
          >
            Today
          </button>
        </div>
      </div>
    ) : null;

  return (
    <div className={cn('relative', className)}>
      {label && (
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {label}
          {required && <span className="ml-0.5 text-rust">*</span>}
        </span>
      )}
      <button
        ref={triggerRef}
        type="button"
        id={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'touch-input flex w-full items-center justify-between gap-2 rounded-xl border bg-surface px-4 py-2.5 text-left text-sm shadow-sm transition-all',
          'hover:border-brand/40 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15',
          open && 'border-brand ring-4 ring-brand/15',
          outOfRange || error ? 'border-rust' : 'border-line',
        )}
      >
        <span className={display ? 'font-medium text-ink' : 'text-ink-faint'}>
          {display || placeholder}
        </span>
        <Calendar size={18} className="shrink-0 text-brand" />
      </button>
      {(error || outOfRange) && (
        <span className="mt-1 block text-xs font-medium text-rust">
          {error ?? 'Choose a date between check-in and today'}
        </span>
      )}
      {hint && !error && !outOfRange && (
        <span className="mt-1 block text-xs text-ink-faint">{hint}</span>
      )}

      {typeof document !== 'undefined' && panel ? createPortal(panel, document.body) : null}
    </div>
  );
}
