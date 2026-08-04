import { X } from 'lucide-react';
import type { TenantNotification } from '../../api/queries';
import { cn } from '../../lib/cn';

export function TenantNotificationToast({
  notification,
  onDismiss,
  onOpen,
}: {
  notification: TenantNotification;
  onDismiss: () => void;
  onOpen: () => void;
}) {
  const isReply = notification.payload?.type === 'complaint_reply';
  const isResolved = notification.payload?.type === 'complaint_resolved';
  const isCheckin = notification.payload?.type === 'checkin';
  const isCheckout = notification.payload?.type === 'checkout';
  const isCheckoutFeedback = notification.payload?.type === 'checkout_feedback';
  const isAnnouncement = notification.payload?.type === 'announcement';

  return (
    <div
      role="status"
      className={cn(
        'pointer-events-auto mx-auto w-full max-w-lg animate-slide-down rounded-2xl border p-4 shadow-panel',
        isReply || isResolved || isCheckoutFeedback || isAnnouncement || isCheckin || isCheckout ? 'border-brand/30 bg-white' : 'border-line bg-surface',
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 flex-1 text-left"
        >
          <p className="text-[10px] font-bold uppercase tracking-widest text-brand">
            {isCheckin
              ? 'Check-in'
              : isCheckout
                ? 'Check-out'
                : isAnnouncement
                  ? 'PG announcement'
                  : isCheckoutFeedback
                    ? 'Check-out feedback'
                    : isResolved
                      ? 'Issue resolved'
                      : isReply
                        ? 'Owner reply'
                        : 'Notification'}
          </p>
          <p className="mt-1 font-semibold text-ink">{notification.title}</p>
          <p className="mt-1 line-clamp-4 whitespace-pre-wrap text-sm text-ink-muted">
            {notification.body}
          </p>
          <p className="mt-2 text-xs font-semibold text-brand">Tap to view</p>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 text-ink-faint hover:bg-paper hover:text-ink"
          aria-label="Dismiss notification"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
