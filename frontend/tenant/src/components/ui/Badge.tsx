import { cn } from '../../lib/cn';

type Tone = 'brand' | 'success' | 'warn' | 'danger' | 'neutral';

const tones: Record<Tone, string> = {
  brand: 'bg-brand-soft text-brand-dark',
  success: 'bg-emerald-50 text-success',
  warn: 'bg-orange-50 text-warn',
  danger: 'bg-rose-50 text-danger',
  neutral: 'bg-paper text-ink-muted',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
