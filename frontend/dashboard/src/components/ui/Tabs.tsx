import { cn } from '../../lib/cn';

export type TabItem = {
  id: string;
  label: string;
  badge?: number | string;
};

type Props = {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
};

export function Tabs({ items, value, onChange, className }: Props) {
  return (
    <div
      role="tablist"
      className={cn('flex gap-1 overflow-x-auto rounded-xl border border-line bg-paper p-1', className)}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'touch-btn inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition',
              active ? 'bg-surface text-ink shadow-panel' : 'text-ink-muted hover:text-ink',
            )}
          >
            {item.label}
            {item.badge != null ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  active ? 'bg-brand-soft text-brand-dark' : 'bg-surface-raised text-ink-muted',
                )}
              >
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
