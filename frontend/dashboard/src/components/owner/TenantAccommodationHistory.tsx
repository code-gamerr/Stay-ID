import { useState } from 'react';
import { Building2, ChevronDown, ChevronUp, MapPin } from 'lucide-react';
import type { AccommodationRecord } from '../../types/accommodation';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { CollapsibleFeedbackForm } from './CollapsibleFeedbackForm';
import { OwnerFeedbackDisplay, type OwnerFeedbackInput } from './OwnerStayFeedbackForm';

function formatStayDate(value: string | null | undefined, withTime = false) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  if (withTime) {
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function statusTone(status: string): 'success' | 'warn' | 'neutral' {
  if (status === 'ACTIVE' || status === 'CHECKOUT_PENDING') return 'success';
  if (status === 'RESERVED') return 'warn';
  return 'neutral';
}

function isCurrentStay(status: string) {
  return status === 'ACTIVE' || status === 'CHECKOUT_PENDING';
}

export function TenantAccommodationHistory({
  history,
  title = 'Where they have stayed',
  description = 'PG, hostel, and co-living stays recorded on nexStayIn (your properties and others on the network).',
  onSubmitFeedback,
  feedbackSubmitting,
}: {
  history: AccommodationRecord[];
  title?: string;
  description?: string;
  onSubmitFeedback?: (stayId: string, data: OwnerFeedbackInput) => void | Promise<void>;
  feedbackSubmitting?: boolean;
}) {
  if (!history.length) {
    return (
      <Card>
        <h3 className="font-display text-base font-bold text-ink">{title}</h3>
        <EmptyState
          className="mt-4"
          title="No stay history yet"
          description="This tenant has not checked in to any property on nexStayIn."
        />
      </Card>
    );
  }

  return (
    <Card>
      <div className="mb-4">
        <h3 className="font-display text-base font-bold text-ink">{title}</h3>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </div>

      <ul className="space-y-3">
        {history.map((stay, index) => (
          <StayHistoryItem
            key={stay.stay_id}
            stay={stay}
            isMostRecent={index === 0}
            onSubmitFeedback={onSubmitFeedback}
            feedbackSubmitting={feedbackSubmitting}
          />
        ))}
      </ul>
    </Card>
  );
}

function StayHistoryItem({
  stay,
  isMostRecent,
  onSubmitFeedback,
  feedbackSubmitting,
}: {
  stay: AccommodationRecord;
  isMostRecent: boolean;
  onSubmitFeedback?: (stayId: string, data: OwnerFeedbackInput) => void | Promise<void>;
  feedbackSubmitting?: boolean;
}) {
  const current = isCurrentStay(stay.status);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const location = `${stay.address}, ${stay.city}, ${stay.state}`;

  return (
    <li className="rounded-xl border border-line/80 bg-paper/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Building2 size={16} className="shrink-0 text-brand" />
            <p className="font-semibold text-ink">{stay.property_name}</p>
            <Badge tone="brand">{stay.property_type_label}</Badge>
            {stay.is_your_property ? (
              <Badge tone="success">Your property</Badge>
            ) : (
              <Badge tone="neutral">Other nexStayIn property</Badge>
            )}
            {isMostRecent && <Badge tone="warn">Most recent</Badge>}
          </div>

          <p className="mt-2 text-sm text-ink">
            {current && stay.room_number && (
              <>
                Room <strong>{stay.room_number}</strong>
                <span className="text-ink-muted"> · </span>
              </>
            )}
            <span className="text-ink-muted">
              {current
                ? `Staying since ${formatStayDate(stay.checkin_at)}`
                : `Check-in ${formatStayDate(stay.checkin_at)}`}
              {stay.checkout_completed_at
                ? ` · Check-out ${formatStayDate(stay.checkout_completed_at, true)}`
                : ''}
            </span>
          </p>

          <button
            type="button"
            onClick={() => setDetailsExpanded((v) => !v)}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
          >
            {detailsExpanded ? 'Hide details' : 'Show address & details'}
            {detailsExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {detailsExpanded && (
            <p className="mt-2 flex items-start gap-1.5 text-sm text-ink-muted">
              <MapPin size={14} className="mt-0.5 shrink-0" />
              <span>{location}</span>
            </p>
          )}

          {stay.owner_feedback && (
            <OwnerFeedbackDisplay
              rating={stay.owner_feedback.rating}
              comments={stay.owner_feedback.comments}
              tags={stay.owner_feedback.tags}
              createdAt={stay.owner_feedback.created_at}
              compact
            />
          )}
          {stay.feedback_required && onSubmitFeedback && (
            <CollapsibleFeedbackForm
              title="Add required feedback"
              description="This stay was checked out without owner feedback."
              submitLabel={feedbackSubmitting ? 'Saving…' : 'Submit feedback'}
              disabled={feedbackSubmitting}
              onSubmit={(data) => onSubmitFeedback(stay.stay_id, data)}
            />
          )}
        </div>
        <Badge tone={statusTone(stay.status)}>{stay.status.replace(/_/g, ' ')}</Badge>
      </div>
    </li>
  );
}
