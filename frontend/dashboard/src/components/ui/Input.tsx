import { forwardRef, InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
};

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
  { className, label, hint, error, id, required, ...props },
  ref,
) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <label className="block space-y-1.5">
      {label && (
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {label}
          {required && <span className="ml-0.5 text-rust">*</span>}
        </span>
      )}
      <input
        ref={ref}
        id={inputId}
        required={required}
        className={cn(
          'touch-input w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink shadow-sm transition-all',
          'placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15',
          error && 'border-rust focus:border-rust focus:ring-rust/15',
          className,
        )}
        {...props}
      />
      {hint && !error && <span className="text-xs text-ink-faint">{hint}</span>}
      {error && <span className="text-xs font-medium text-rust">{error}</span>}
    </label>
  );
});
