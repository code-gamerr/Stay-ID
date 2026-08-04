import { type ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Props = {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

/** Layout wrapper for labeled form controls. */
export function FormField({ label, hint, error, required, className, children }: Props) {
  return (
    <div className={cn('block space-y-1.5', className)}>
      {label ? (
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </span>
      ) : null}
      {children}
      {hint && !error ? <span className="text-xs text-ink-faint">{hint}</span> : null}
      {error ? <span className="text-xs font-medium text-danger">{error}</span> : null}
    </div>
  );
}
