import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  exchangeCheckinAccess,
  fetchTenantNotifications,
  type TenantNotification,
} from '../api/queries';
import { useSessionStore } from '../store/session';

const TOAST_MS = 10_000;

export function useTenantNotificationAlerts() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const knownIds = useRef<Set<string> | null>(null);
  const [toast, setToast] = useState<TenantNotification | null>(null);
  const setSession = useSessionStore((s) => s.setSession);
  const clearSession = useSessionStore((s) => s.clearSession);
  const phone = useSessionStore((s) => s.phone);

  const notifications = useQuery({
    queryKey: ['tenant-notifications'],
    queryFn: fetchTenantNotifications,
    refetchInterval: 15_000,
  });

  const unreadCount = (notifications.data ?? []).filter((n) => !n.read_at).length;

  useEffect(() => {
    const items = notifications.data ?? [];
    if (knownIds.current === null) {
      knownIds.current = new Set(items.map((n) => n.notification_id));
      return;
    }

    const fresh = items.filter(
      (n) => !knownIds.current!.has(n.notification_id) && !n.read_at,
    );
    if (!fresh.length) return;

    for (const item of fresh) {
      knownIds.current!.add(item.notification_id);
    }

    const next = fresh[0];
    const payload = next.payload;

    if (payload?.type === 'checkout' && payload.forceLogout) {
      clearSession({ keepPhone: true });
      void queryClient.clear();
      navigate('/login', { replace: true });
      return;
    }

    if (payload?.type === 'checkin') {
      void queryClient.invalidateQueries({ queryKey: ['tenant-me'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-payments'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-announcements'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-accommodation-history'] });

      const accessToken = payload.accessToken;
      const isAuthenticated = useSessionStore.getState().isAuthenticated();
      if (accessToken && !isAuthenticated) {
        void exchangeCheckinAccess(accessToken)
          .then((data) => {
            setSession({
              accessToken: data.accessToken,
              phone: data.phone ?? phone,
              fullName: data.fullName,
              identityUserId: data.identityUserId,
              pinSet: data.pinSet ?? true,
            });
            void queryClient.invalidateQueries();
          })
          .catch(() => undefined);
      }
    }

    if (location.pathname === '/notifications') return;

    setToast(next);

    if (
      payload?.type === 'complaint_reply' ||
      payload?.type === 'complaint_resolved' ||
      payload?.complaintId
    ) {
      void queryClient.invalidateQueries({ queryKey: ['tenant-complaints'] });
    }
    if (payload?.type === 'checkout_feedback') {
      void queryClient.invalidateQueries({ queryKey: ['tenant-checkout-feedback-pending'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-me'] });
    }
    if (payload?.type === 'announcement') {
      void queryClient.invalidateQueries({ queryKey: ['tenant-announcements'] });
    }
  }, [
    notifications.data,
    location.pathname,
    queryClient,
    clearSession,
    navigate,
    setSession,
    phone,
  ]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function dismissToast() {
    setToast(null);
  }

  function openToast() {
    if (!toast) return;
    const payload = toast.payload;
    const isAnnouncement = payload?.type === 'announcement';
    const isCheckoutFeedback = payload?.type === 'checkout_feedback';
    const isCheckin = payload?.type === 'checkin';
    const isComplaint =
      payload?.type === 'complaint_reply' ||
      payload?.type === 'complaint_resolved' ||
      Boolean(payload?.complaintId);
    setToast(null);

    if (isCheckin || isAnnouncement || isCheckoutFeedback) {
      navigate('/');
      return;
    }
    navigate(isComplaint ? (payload?.feedbackRequired ? '/' : '/complaints') : '/notifications');
  }

  return { toast, unreadCount, dismissToast, openToast };
}
