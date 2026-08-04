import { Link } from 'react-router-dom';
import type { TenantNotification } from '../../api/queries';
import { Card } from '../ui/Card';

export function TenantNotificationsPanel({
  notifications,
  limit = 5,
  showViewAll = true,
}: {
  notifications: TenantNotification[];
  limit?: number;
  showViewAll?: boolean;
}) {
  const items = notifications.slice(0, limit);

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Notifications</p>
          <p className="text-sm font-semibold text-ink">Recent updates</p>
        </div>
        {showViewAll ? (
          <Link to="/notifications" className="text-xs font-semibold text-brand">
            View all
          </Link>
        ) : null}
      </div>
      {items.length ? (
        <div className="space-y-2">
          {items.map((n) => (
            <Link
              key={n.notification_id}
              to={
                n.payload?.type === 'checkout_feedback'
                  ? '/'
                  : n.payload?.type === 'complaint_resolved' || n.payload?.complaintId
                    ? '/complaints'
                    : '/notifications'
              }
              className="block rounded-xl border border-line bg-white px-3 py-2.5 hover:border-brand/30"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {n.payload?.type === 'complaint_reply' ? (
                    <p className="text-[10px] font-bold uppercase tracking-wide text-brand">Owner reply</p>
                  ) : null}
                  {n.payload?.type === 'complaint_resolved' ? (
                    <p className="text-[10px] font-bold uppercase tracking-wide text-success">Issue resolved</p>
                  ) : null}
                  {n.payload?.type === 'checkout_feedback' ? (
                    <p className="text-[10px] font-bold uppercase tracking-wide text-success">Check-out feedback</p>
                  ) : null}
                  {n.payload?.type === 'announcement' ? (
                    <p className="text-[10px] font-bold uppercase tracking-wide text-brand">PG announcement</p>
                  ) : null}
                  <p className="truncate font-medium text-ink">{n.title}</p>
                  <p className="mt-0.5 line-clamp-2 whitespace-pre-wrap text-xs text-ink-muted">{n.body}</p>
                </div>
                {!n.read_at ? (
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-muted">No notifications yet.</p>
      )}
    </Card>
  );
}
