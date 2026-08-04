import { FormEvent, useState } from 'react';
import { ChevronDown, ChevronUp, Star } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';

export type OwnerFeedbackInput = {
  rating: number;
  comments: string;
  tags?: string[];
};

const TAG_OPTIONS = ['Paid on time', 'Kept room clean', 'Quiet tenant', 'Would host again', 'Issues at checkout'];

export function OwnerStayFeedbackForm({
  title = 'Owner feedback (required)',
  description = 'Share how this tenant was during their stay. This is required before checkout can be completed.',
  initial,
  submitLabel = 'Save feedback',
  disabled,
  hideSubmitButton,
  onValuesChange,
  onSubmit,
}: {
  title?: string;
  description?: string;
  initial?: Partial<OwnerFeedbackInput>;
  submitLabel?: string;
  disabled?: boolean;
  /** When true, parent handles submit (e.g. checkout Continue / Complete). */
  hideSubmitButton?: boolean;
  onValuesChange?: (data: OwnerFeedbackInput) => void;
  onSubmit: (data: OwnerFeedbackInput) => void | Promise<void>;
}) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comments, setComments] = useState(initial?.comments ?? '');
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [error, setError] = useState<string>();

  function emitValues(next: { rating?: number; comments?: string; tags?: string[] }) {
    const r = next.rating ?? rating;
    const c = next.comments ?? comments;
    const t = next.tags ?? tags;
    onValuesChange?.({ rating: r, comments: c.trim(), tags: t });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    if (rating < 1) {
      setError('Please select a star rating.');
      return;
    }
    if (comments.trim().length < 10) {
      setError('Please write at least 10 characters of feedback.');
      return;
    }
    await onSubmit({ rating, comments: comments.trim(), tags });
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div>
        <h4 className="font-semibold text-ink">{title}</h4>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </div>
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">Rating</p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              disabled={disabled}
              onClick={() => {
                setRating(n);
                emitValues({ rating: n });
              }}
              className="touch-btn rounded-lg p-1"
              aria-label={`${n} stars`}
            >
              <Star
                size={28}
                className={cn(
                  n <= rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300',
                )}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {TAG_OPTIONS.map((tag) => {
          const on = tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              disabled={disabled}
              onClick={() => {
                const next = on ? tags.filter((t) => t !== tag) : [...tags, tag];
                setTags(next);
                emitValues({ tags: next });
              }}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-semibold',
                on ? 'border-brand bg-brand-soft text-brand' : 'border-line text-ink-muted',
              )}
            >
              {tag}
            </button>
          );
        })}
      </div>
      <label className="block text-sm">
        <span className="mb-1.5 block font-semibold text-ink">Comments *</span>
        <textarea
          required
          minLength={10}
          disabled={disabled}
          value={comments}
          onChange={(e) => {
            setComments(e.target.value);
            emitValues({ comments: e.target.value });
          }}
          placeholder="How was rent behaviour, cleanliness, noise, and checkout?"
          className="touch-input min-h-28 w-full rounded-xl border border-line px-3 py-2 text-sm"
        />
      </label>
      {error && <p className="text-sm text-rust">{error}</p>}
      {!hideSubmitButton && (
        <Button type="submit" disabled={disabled}>
          {submitLabel}
        </Button>
      )}
    </form>
  );
}

function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={cn(n <= rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300')}
        />
      ))}
      <span className="ml-1 text-xs font-semibold tabular-nums text-ink">{rating}/5</span>
    </div>
  );
}

function formatFeedbackDate(createdAt: string) {
  return new Date(createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function OwnerFeedbackDisplay({
  rating,
  comments,
  tags,
  createdAt,
  compact = true,
}: {
  rating: number;
  comments: string;
  tags?: string[];
  createdAt?: string;
  /** When true (default), shows a one-line summary with expand control. */
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const tagLine = tags?.length ? tags.join(' · ') : '';
  const preview =
    tagLine ||
    (comments.length > 48 ? `${comments.slice(0, 48).trim()}…` : comments) ||
    'No comment';

  if (!compact) {
    return (
      <div className="mt-2 rounded-xl border border-amber-200/80 bg-amber-50/60 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-amber-900/80">Owner feedback</p>
        <div className="mt-1">
          <StarRating rating={rating} size={16} />
        </div>
        <p className="mt-2 text-sm text-ink">{comments}</p>
        {tagLine && <p className="mt-2 text-xs text-ink-muted">{tagLine}</p>}
        {createdAt && (
          <p className="mt-2 text-xs text-ink-faint">{formatFeedbackDate(createdAt)}</p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-2 overflow-hidden rounded-lg border border-amber-200/70 bg-amber-50/50">
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-amber-50"
        >
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-amber-900/75">
            Feedback
          </span>
          <StarRating rating={rating} size={12} />
          <span className="min-w-0 flex-1 truncate text-xs text-ink-muted">{preview}</span>
          {createdAt && (
            <span className="hidden shrink-0 text-[10px] text-ink-faint sm:inline">
              {formatFeedbackDate(createdAt)}
            </span>
          )}
          <ChevronDown size={16} className="shrink-0 text-amber-800/60" aria-hidden />
        </button>
      ) : (
        <div className="px-3 py-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-amber-900/80">
              Owner feedback
            </p>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand hover:underline"
            >
              Show less
              <ChevronUp size={14} aria-hidden />
            </button>
          </div>
          <div className="mt-1.5">
            <StarRating rating={rating} size={14} />
          </div>
          {comments.trim() && <p className="mt-2 text-sm leading-relaxed text-ink">{comments}</p>}
          {tagLine && <p className="mt-2 text-xs text-ink-muted">{tagLine}</p>}
          {createdAt && (
            <p className="mt-2 text-xs text-ink-faint">{formatFeedbackDate(createdAt)}</p>
          )}
        </div>
      )}
    </div>
  );
}
