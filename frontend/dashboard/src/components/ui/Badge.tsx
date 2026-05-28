import { cn } from '../../lib/cn';

const tones = {
  brand: 'bg-brand-soft text-brand border-brand/20',
  success: 'bg-emerald-50 text-success border-emerald-200',
  good: 'bg-emerald-50 text-success border-emerald-200',
  warn: 'bg-amber-50 text-warn border-amber-200',
  danger: 'bg-rose-50 text-rust border-rose-200',
  neutral: 'bg-paper text-ink-muted border-line',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof tones;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
