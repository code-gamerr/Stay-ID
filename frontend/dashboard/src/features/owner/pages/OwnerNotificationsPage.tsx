import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { cn } from '../../../lib/cn';
import {
  fetchOwnerNotifications,
  markAllOwnerNotificationsRead,
  markOwnerNotificationRead,
  ownerNotificationHref,
  formatRelativeTime,
} from '../../../api/queries';

export function OwnerNotificationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const notifications = useQuery({ queryKey: ['owner-notifications'], queryFn: fetchOwnerNotifications });

  const markRead = useMutation({
    mutationFn: markOwnerNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['owner-notifications-unread'] });
    },
  });

  const markAllRead = useMutation({
    mutationFn: markAllOwnerNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['owner-notifications-unread'] });
    },
  });

  const items = notifications.data ?? [];
  const unreadCount = items.filter((n) => !n.read_at).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Notification center"
        description="Check-ins, payments, device approvals, and other updates for your property."
        action={
          unreadCount > 0 ? (
            <Button
              variant="secondary"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
            >
              Mark all read
            </Button>
          ) : undefined
        }
      />
      <Card>
        {notifications.isLoading ? (
          <p className="text-sm text-ink-muted">Loading notifications…</p>
        ) : items.length ? (
          <div className="divide-y divide-line">
            {items.map((n) => (
              <button
                key={n.notification_id}
                type="button"
                onClick={() => {
                  if (!n.read_at) markRead.mutate(n.notification_id);
                  navigate(ownerNotificationHref(n));
                }}
                className={cn(
                  'flex w-full items-start gap-3 px-1 py-4 text-left transition-colors hover:bg-slate-50/80',
                  !n.read_at && 'bg-brand/5',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink">{n.title}</p>
                    {!n.read_at ? <Badge tone="brand">New</Badge> : null}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-ink-muted">{n.body}</p>
                  <p className="mt-2 text-xs text-ink-faint">{formatRelativeTime(n.created_at)}</p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState title="No notifications yet" description="Updates about check-ins, payments, and tenant activity will appear here." />
        )}
      </Card>
    </div>
  );
}
