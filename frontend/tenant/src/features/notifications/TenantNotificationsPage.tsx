import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchTenantNotifications, markNotificationRead } from '../../api/queries';
import { Card } from '../../components/ui/Card';

export function TenantNotificationsPage() {
  const queryClient = useQueryClient();
  const notifications = useQuery({
    queryKey: ['tenant-notifications'],
    queryFn: fetchTenantNotifications,
  });

  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['tenant-notifications'] }),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-ink">Notifications</h1>
        <p className="text-sm text-ink-muted">Payment and complaint updates.</p>
      </div>

      {notifications.isLoading ? (
        <p className="text-sm text-ink-muted">Loading…</p>
      ) : (
        <div className="space-y-3">
          {(notifications.data ?? []).map((n) => (
            <button
              key={n.notification_id}
              type="button"
              className="w-full text-left"
              onClick={() => {
                if (!n.read_at) markRead.mutate(n.notification_id);
              }}
            >
              <Card className={!n.read_at ? 'border-brand/30 bg-brand-soft/40' : ''}>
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
                <p className="font-semibold text-ink">{n.title}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink-muted">{n.body}</p>
                <p className="mt-2 text-[10px] text-ink-faint">
                  {new Date(n.created_at).toLocaleString('en-IN')}
                </p>
              </Card>
            </button>
          ))}
          {!notifications.data?.length ? (
            <Card>
              <p className="text-sm text-ink-muted">No notifications yet.</p>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
