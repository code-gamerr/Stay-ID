import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { OwnerStayFeedbackForm, type OwnerFeedbackInput } from './OwnerStayFeedbackForm';

type Props = {
  title?: string;
  description?: string;
  submitLabel?: string;
  disabled?: boolean;
  onSubmit: (data: OwnerFeedbackInput) => void | Promise<void>;
};

/** Collapsed by default; owner expands to add required feedback. */
export function CollapsibleFeedbackForm({
  title = 'Feedback required',
  description = 'Add owner feedback for this completed stay.',
  submitLabel,
  disabled,
  onSubmit,
}: Props) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 flex w-full items-center justify-between gap-2 rounded-lg border border-dashed border-brand/35 bg-brand/5 px-3 py-2 text-left text-sm font-semibold text-brand transition-colors hover:bg-brand/10"
      >
        <span>{title}</span>
        <ChevronDown size={16} aria-hidden />
      </button>
    );
  }

  return (
    <div className="mt-2 rounded-lg border border-brand/25 bg-brand-soft/20 p-3">
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="mb-2 inline-flex items-center gap-0.5 text-xs font-semibold text-ink-muted hover:text-ink"
      >
        Collapse
        <ChevronUp size={14} aria-hidden />
      </button>
      <OwnerStayFeedbackForm
        title={title}
        description={description}
        submitLabel={submitLabel}
        disabled={disabled}
        onSubmit={async (data) => {
          await onSubmit(data);
          setOpen(false);
        }}
      />
    </div>
  );
}
