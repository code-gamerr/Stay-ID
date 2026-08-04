import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { BottomSheet, Button, Text } from '../ui';
import { PressableScale } from '../motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { timeAgo } from '../../lib/format';
import { useOwnerStackNavigation } from '../../navigation/types';
import {
  fetchOwnerNotificationUnreadCount,
  fetchOwnerNotifications,
  markAllOwnerNotificationsRead,
  markOwnerNotificationRead,
  ownerNotificationTarget,
  type OwnerNotification,
} from '../../api/owner';
import { useState } from 'react';

function tagFor(n: OwnerNotification): { label: string; color: string } | null {
  const trigger = n.payload?.trigger;
  const type = n.payload?.type;
  if (type === 'tenant_device_verification') return { label: 'Device', color: 'brand' };
  if (trigger === 'COMPLAINT_UPDATE') return { label: 'Complaint', color: 'warn' };
  if (trigger === 'CHECKIN') return { label: 'Check-in', color: 'success' };
  if (trigger === 'CHECKOUT') return { label: 'Check-out', color: 'neutral' };
  if (trigger === 'RENT_DUE_BEFORE' || trigger === 'RENT_DUE_AFTER' || trigger === 'PAYMENT_CONFIRMED') {
    return { label: 'Payment', color: 'warn' };
  }
  if (trigger === 'MAINTENANCE') return { label: 'Maintenance', color: 'warn' };
  return null;
}

/**
 * Owner dashboard notification bell — badge + inbox sheet.
 * Tapping a complaint alert opens Complaints so the owner can update status.
 */
export function OwnerNotificationBell() {
  const colors = useThemeColors();
  const stack = useOwnerStackNavigation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const unread = useQuery({
    queryKey: ['owner-notifications-unread'],
    queryFn: fetchOwnerNotificationUnreadCount,
    refetchInterval: 45_000,
  });

  const list = useQuery({
    queryKey: ['owner-notifications'],
    queryFn: fetchOwnerNotifications,
    enabled: open,
    refetchInterval: open ? 30_000 : false,
  });

  const markOne = useMutation({
    mutationFn: markOwnerNotificationRead,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['owner-notifications'] });
      void qc.invalidateQueries({ queryKey: ['owner-notifications-unread'] });
    },
  });

  const markAll = useMutation({
    mutationFn: markAllOwnerNotificationsRead,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['owner-notifications'] });
      void qc.invalidateQueries({ queryKey: ['owner-notifications-unread'] });
    },
  });

  const count = unread.data?.count ?? 0;
  const items = (list.data ?? []).slice(0, 10);

  const openTarget = (n: OwnerNotification) => {
    if (!n.read_at) markOne.mutate(n.notification_id);
    setOpen(false);
    const target = ownerNotificationTarget(n);
    if (target.screen === 'OwnerComplaints') {
      stack.navigate('OwnerComplaints', { complaintId: target.complaintId });
    } else if (target.screen === 'OwnerPayments') {
      stack.navigate('OwnerTabs', { screen: 'OwnerPayments' });
    } else {
      stack.navigate(target.screen);
    }
  };

  const tagColor = (c: string) => {
    if (c === 'warn') return colors.warn;
    if (c === 'success') return colors.success;
    if (c === 'brand') return colors.brand;
    return colors.inkMuted;
  };

  return (
    <>
      <PressableScale
        onPress={() => setOpen(true)}
        style={[styles.bell, { backgroundColor: colors.card, borderColor: colors.line }]}
      >
        <Ionicons name="notifications-outline" size={22} color={colors.ink} />
        {count > 0 ? (
          <View style={[styles.badge, { backgroundColor: colors.brand, borderColor: colors.card }]}>
            <Text variant="caption" weight="bold" color="#FFFFFF" style={{ fontSize: 10, lineHeight: 12 }}>
              {count > 99 ? '99+' : String(count)}
            </Text>
          </View>
        ) : null}
      </PressableScale>

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Notifications"
        subtitle={count > 0 ? `${count} unread — tap to open` : 'You’re all caught up'}
        headerRight={
          count > 0 ? (
            <Button
              title="Mark all"
              variant="ghost"
              size="sm"
              fullWidth={false}
              onPress={() => markAll.mutate()}
              loading={markAll.isPending}
            />
          ) : undefined
        }
        style={{ maxHeight: '88%' }}
      >
        {list.isLoading ? (
          <Text variant="bodyMuted" center color={colors.inkMuted} style={{ paddingVertical: spacing['2xl'] }}>
            Loading…
          </Text>
        ) : items.length === 0 ? (
          <Text variant="bodyMuted" center color={colors.inkMuted} style={{ paddingVertical: spacing['2xl'] }}>
            No notifications yet. Tenant complaints and payments will show here.
          </Text>
        ) : (
          <View style={styles.list}>
            {items.map((n) => {
              const tag = tagFor(n);
              return (
                <PressableScale key={n.notification_id} onPress={() => openTarget(n)}>
                  <View
                    style={[
                      styles.row,
                      {
                        backgroundColor: n.read_at ? colors.surfaceRaised : colors.brandSoft,
                        borderColor: colors.lineSoft,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      {tag ? (
                        <Text
                          variant="overline"
                          color={tagColor(tag.color)}
                          style={{ marginBottom: 2 }}
                        >
                          {tag.label}
                        </Text>
                      ) : null}
                      <Text variant="label" color={colors.ink} numberOfLines={1}>
                        {n.title}
                      </Text>
                      <Text variant="caption" color={colors.inkMuted} numberOfLines={2}>
                        {n.body}
                      </Text>
                      <Text variant="captionMuted" color={colors.inkFaint} style={{ marginTop: 4 }}>
                        {timeAgo(n.created_at)}
                      </Text>
                    </View>
                    {!n.read_at ? (
                      <View style={[styles.dot, { backgroundColor: colors.brand }]} />
                    ) : (
                      <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
                    )}
                  </View>
                </PressableScale>
              );
            })}
          </View>
        )}

        <Button
          title="Open full inbox"
          variant="secondary"
          onPress={() => {
            setOpen(false);
            stack.navigate('OwnerNotifications');
          }}
        />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  bell: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  list: { gap: spacing.sm, maxHeight: 420 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
});
