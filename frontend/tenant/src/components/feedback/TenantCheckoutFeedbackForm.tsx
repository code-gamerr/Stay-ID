import { FormEvent, useState } from 'react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';

export type CheckoutFeedbackInput = {
  overall_rating: number;
  cleanliness_rating: number;
  management_rating: number;
  would_recommend_rating: number;
  comments?: string;
};

export const CHECKOUT_FEEDBACK_QUESTIONS = [
  { key: 'overall_rating' as const, label: 'Overall stay experience' },
  { key: 'cleanliness_rating' as const, label: 'How clean was the property?' },
  { key: 'management_rating' as const, label: 'How responsive was PG management?' },
  { key: 'would_recommend_rating' as const, label: 'Would you recommend this PG?' },
];

function RatingTen({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          onClick={() => onChange(n)}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-colors',
            n <= value
              ? 'bg-brand text-white shadow-sm'
              : 'border border-line bg-white text-ink-muted hover:border-brand/40',
          )}
          aria-label={`${n} out of 10`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export function TenantCheckoutFeedbackForm({
  propertyName,
  disabled,
  onSubmit,
}: {
  propertyName: string;
  disabled?: boolean;
  onSubmit: (data: CheckoutFeedbackInput) => void | Promise<void>;
}) {
  const [values, setValues] = useState<CheckoutFeedbackInput>({
    overall_rating: 0,
    cleanliness_rating: 0,
    management_rating: 0,
    would_recommend_rating: 0,
    comments: '',
  });
  const [error, setError] = useState<string>();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    for (const q of CHECKOUT_FEEDBACK_QUESTIONS) {
      if (values[q.key] < 1) {
        setError(`Please rate: ${q.label.toLowerCase()}.`);
        return;
      }
    }
    await onSubmit({
      ...values,
      comments: values.comments?.trim() || undefined,
    });
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div>
        <p className="font-semibold text-ink">Rate your stay at {propertyName}</p>
        <p className="mt-1 text-sm text-ink-muted">
          Score each question out of 10. This feedback is saved for this property and reviewed by nexStayIn admin.
        </p>
      </div>

      {CHECKOUT_FEEDBACK_QUESTIONS.map((q) => (
        <div key={q.key}>
          <p className="mb-2 text-sm font-medium text-ink">{q.label}</p>
          <RatingTen
            value={values[q.key]}
            disabled={disabled}
            onChange={(n) => setValues((prev) => ({ ...prev, [q.key]: n }))}
          />
        </div>
      ))}

      <textarea
        className="min-h-20 w-full rounded-xl border border-line px-3 py-3 text-sm outline-none focus:border-brand"
        placeholder="Anything else about your stay? (optional)"
        value={values.comments ?? ''}
        onChange={(e) => setValues((prev) => ({ ...prev, comments: e.target.value }))}
        disabled={disabled}
      />

      {error ? <p className="text-sm text-rust">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={disabled}>
        Submit stay feedback
      </Button>
    </form>
  );
}
