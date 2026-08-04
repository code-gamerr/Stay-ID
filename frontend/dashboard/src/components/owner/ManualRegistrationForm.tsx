import { Camera } from 'lucide-react';
import type { ReactNode, SelectHTMLAttributes, InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { Input } from '../ui/Input';

const fieldClass =
  'touch-input w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink shadow-sm transition-all placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15';

export function RegistrationSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h3 className="border-b border-line pb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
        {title}
      </h3>
      {children}
    </section>
  );
}

export function RegistrationFieldGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-5 sm:grid-cols-2">{children}</div>;
}

export function RegistrationSelect({
  label,
  required,
  hint,
  className,
  colSpan,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  required?: boolean;
  colSpan?: 1 | 2;
}) {
  return (
    <label className={cn('block space-y-1.5', colSpan === 2 && 'sm:col-span-2', className)}>
      <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {label}
        {required && <span className="ml-0.5 text-rust">*</span>}
      </span>
      <select
        className={cn(fieldClass, 'appearance-none bg-[length:1rem] bg-[right_0.75rem_center] bg-no-repeat pr-10')}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
        }}
        {...props}
      >
        {children}
      </select>
      {hint && <span className="text-xs text-ink-faint">{hint}</span>}
    </label>
  );
}

export function RegistrationAgeDisplay({
  label,
  age,
  className,
}: {
  label: string;
  age: number | null;
  className?: string;
}) {
  return (
    <div className={cn('block space-y-1.5', className)}>
      <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</span>
      <div
        className={cn(
          fieldClass,
          'flex min-h-[42px] items-center bg-slate-50/80 text-ink',
          age == null && 'text-ink-faint',
        )}
        aria-live="polite"
      >
        {age != null ? `${age} years` : 'Calculated from date of birth'}
      </div>
    </div>
  );
}

export function RegistrationPhotoUpload({
  previewUrl,
  fileName,
  onFileChange,
  className,
}: {
  previewUrl: string | null;
  fileName: string | null;
  onFileChange: (file: File | null) => void;
  className?: string;
}) {
  return (
    <label
      className={cn(
        'group flex h-[7.5rem] w-[7.5rem] shrink-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-line bg-slate-50/50 p-2 transition hover:border-brand hover:bg-brand/5',
        className,
      )}
    >
      {previewUrl ? (
        <img src={previewUrl} alt="" className="h-16 w-16 rounded-full object-cover ring-2 ring-white" />
      ) : (
        <Camera className="text-ink-faint transition group-hover:text-brand" size={26} strokeWidth={1.5} />
      )}
      <span className="text-center text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
        Photo
      </span>
      <span className="max-w-full truncate px-1 text-center text-[10px] text-ink-faint">
        {fileName ?? 'Required'}
      </span>
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
      />
    </label>
  );
}

export function RegistrationTextField(
  props: InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    hint?: string;
    error?: string;
    colSpan?: 1 | 2;
  },
) {
  const { colSpan, className, ...rest } = props;
  return (
    <div className={cn(colSpan === 2 && 'sm:col-span-2', className)}>
      <Input {...rest} />
    </div>
  );
}
