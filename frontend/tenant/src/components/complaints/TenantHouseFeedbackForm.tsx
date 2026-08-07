import { FormEvent, useState } from 'react';
import { Star } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';

export type HouseFeedbackInput = {
  rating: number;
  comments: string;
  tags?: string[];
};

const TAG_OPTIONS = [
  'Issue handled well',
  'Quick response',
  'Room condition good',
  'Would recommend',
  'Poor resolution',
];

export function TenantHouseFeedbackForm({
  title,
  description,
  submitLabel = 'Submit feedback',
  disabled,
  onSubmit,
}: {
  title: string;
  description?: string;
  submitLabel?: string;
  disabled?: boolean;
  onSubmit: (data: HouseFeedbackInput) => void | Promise<void>;
}) {
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState<string>();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    if (rating < 1) {
      setError('Please select a star rating.');
      return;
    }
    if (comments.trim().length < 10) {
      setError('Please write at least 10 characters.');
      return;
    }
    await onSubmit({ rating, comments: comments.trim(), tags });
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
      <div>
        <p className="font-semibold text-ink">{title}</p>
        {description ? <p className="mt-1 text-sm text-ink-muted">{description}</p> : null}
      </div>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={disabled}
            onClick={() => setRating(n)}
            className="rounded-lg p-1"
            aria-label={`${n} stars`}
          >
            <Star
              size={24}
              className={cn(n <= rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300')}
            />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {TAG_OPTIONS.map((tag) => {
          const on = tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              disabled={disabled}
              onClick={() => setTags(on ? tags.filter((t) => t !== tag) : [...tags, tag])}
              className={cn(
                'rounded-full border px-2.5 py-1 text-xs font-semibold',
                on ? 'border-brand bg-brand-soft text-brand' : 'border-line text-ink-muted',
              )}
            >
              {tag}
            </button>
          );
        })}
      </div>
      <textarea
        className="min-h-24 w-full rounded-xl border border-line px-3 py-3 text-sm outline-none focus:border-brand"
        placeholder="How was the issue handled? This goes to nexStayIn admin for PG quality monitoring."
        value={comments}
        onChange={(e) => setComments(e.target.value)}
        disabled={disabled}
      />
      {error ? <p className="text-sm text-rust">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={disabled}>
        {submitLabel}
      </Button>
    </form>
  );
}
