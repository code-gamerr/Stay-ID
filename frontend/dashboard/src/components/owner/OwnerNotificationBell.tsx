import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  fetchOwnerNotificationUnreadCount,
  fetchOwnerNotifications,
  formatRelativeTime,
  markAllOwnerNotificationsRead,
  markOwnerNotificationRead,
  ownerNotificationHref,
  type OwnerNotification,
} from '../../api/queries';
import { cn } from '../../lib/cn';

function NotificationItem({
  notification,
  onNavigate,
}: {
  notification: OwnerNotification;
  onNavigate: (notification: OwnerNotification) => void;
}) {
  const trigger = notification.payload?.trigger;
  const type = notification.payload?.type;

  return (
    <button
      type="button"
      onClick={() => onNavigate(notification)}
      className={cn(
        'flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-50',
        !notification.read_at && 'bg-brand/5',
      )}
    >
      <div className="min-w-0 flex-1">
        {type === 'tenant_device_verification' ? (
          <p className="text-[10px] font-bold uppercase tracking-wide text-brand">Device approval</p>
        ) : trigger === 'CHECKIN' ? (
          <p className="text-[10px] font-bold uppercase tracking-wide text-success">Check-in</p>
        ) : trigger === 'CHECKOUT' ? (
          <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">Check-out</p>
        ) : trigger === 'COMPLAINT_UPDATE' ? (
          <p className="text-[10px] font-bold uppercase tracking-wide text-warning">Complaint</p>
        ) : trigger === 'RENT_DUE_BEFORE' || trigger === 'RENT_DUE_AFTER' ? (
          <p className="text-[10px] font-bold uppercase tracking-wide text-warning">Payment</p>
        ) : null}
        <p className="truncate text-sm font-semibold text-ink">{notification.title}</p>
        <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">{notification.body}</p>
        <p className="mt-1 text-[10px] text-ink-faint">{formatRelativeTime(notification.created_at)}</p>
      </div>
      {!notification.read_at ? (
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />
      ) : null}
    </button>
  );
}

export function OwnerNotificationBell() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const notifications = useQuery({
    queryKey: ['owner-notifications'],
    queryFn: fetchOwnerNotifications,
    enabled: open,
    refetchInterval: open ? 30_000 : false,
  });

  const unread = useQuery({
    queryKey: ['owner-notifications-unread'],
    queryFn: fetchOwnerNotificationUnreadCount,
    refetchInterval: 60_000,
  });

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

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const unreadCount = unread.data?.count ?? 0;
  const items = notifications.data ?? [];

  const handleNavigate = (notification: OwnerNotification) => {
    if (!notification.read_at) {
      markRead.mutate(notification.notification_id);
    }
    setOpen(false);
    navigate(ownerNotificationHref(notification));
  };

  return (
    <div ref={panelRef} className="relative">
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen((v) => !v)}
        className="touch-btn relative rounded-xl border border-line bg-white p-2.5 shadow-sm"
        aria-label={unreadCount ? `${unreadCount} unread notifications` : 'Notifications'}
        aria-expanded={open}
      >
        <Bell size={18} className="text-ink-muted" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white shadow-glow shadow-brand-glow">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </motion.button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-white shadow-xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div>
                <p className="text-sm font-bold text-ink">Notifications</p>
                {unreadCount > 0 ? (
                  <p className="text-xs text-ink-muted">{unreadCount} unread</p>
                ) : (
                  <p className="text-xs text-ink-muted">You&apos;re all caught up</p>
                )}
              </div>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={() => markAllRead.mutate()}
                  disabled={markAllRead.isPending}
                  className="text-xs font-semibold text-brand hover:underline disabled:opacity-50"
                >
                  Mark all read
                </button>
              ) : null}
            </div>

            <div className="max-h-[min(24rem,60vh)] overflow-y-auto p-2">
              {notifications.isLoading ? (
                <p className="px-3 py-6 text-center text-sm text-ink-muted">Loading…</p>
              ) : items.length ? (
                items.slice(0, 8).map((n) => (
                  <NotificationItem key={n.notification_id} notification={n} onNavigate={handleNavigate} />
                ))
              ) : (
                <p className="px-3 py-6 text-center text-sm text-ink-muted">No notifications yet.</p>
              )}
            </div>

            <div className="border-t border-line px-4 py-2.5">
              <Link
                to="/owner/notifications"
                onClick={() => setOpen(false)}
                className="block text-center text-xs font-semibold text-brand hover:underline"
              >
                View all notifications
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
