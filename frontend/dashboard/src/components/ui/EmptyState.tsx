import { Inbox } from 'lucide-react';

export function EmptyState({
  title = 'No data yet',
  description = 'Create records via the API or add data in your database to see them here.',
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-paper/40 px-6 py-14 text-center${className ? ` ${className}` : ''}`}
    >
      <Inbox className="mb-3 text-ink-faint" size={32} strokeWidth={1.5} />
      <p className="font-display text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-ink-muted">{description}</p>
    </div>
  );
}
