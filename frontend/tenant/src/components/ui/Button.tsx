import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';

const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-brand to-teal-500 text-white shadow-md shadow-brand/20 hover:bg-brand-dark',
  secondary: 'border border-line bg-white text-ink hover:bg-paper',
  outline: 'border-2 border-brand/30 bg-transparent text-brand hover:bg-brand-soft',
  ghost: 'text-ink-muted hover:bg-paper hover:text-ink',
  danger: 'bg-danger text-white shadow-md',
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
    sm: 'px-3 py-2 text-xs rounded-lg',
    md: 'px-4 py-3 text-sm rounded-xl',
    lg: 'px-6 py-3.5 text-base rounded-xl',
  };

  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex min-h-[2.75rem] items-center justify-center gap-2 font-semibold transition disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});
