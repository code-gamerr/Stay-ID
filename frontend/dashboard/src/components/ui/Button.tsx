import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';

const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-brand to-teal-500 text-white shadow-md shadow-brand/25 hover:shadow-lg hover:shadow-brand/30 hover:scale-[1.02] active:scale-[0.98] btn-shine',
  secondary: 'border border-line bg-surface text-ink hover:bg-paper hover:border-brand/30',
  outline: 'border-2 border-brand/30 bg-transparent text-brand hover:bg-brand-soft',
  ghost: 'text-ink-muted hover:bg-paper hover:text-ink',
  danger: 'bg-gradient-to-r from-rust to-rose-600 text-white shadow-md shadow-rust/20',
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { className, variant = 'primary', size = 'md', ...props },
  ref,
) {
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3 text-base rounded-xl',
  };

  return (
    <button
      ref={ref}
      className={cn(
        'touch-btn inline-flex items-center justify-center gap-2 font-semibold transition-all duration-300 ease-out disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});
