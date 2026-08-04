import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Button, Card, EmptyState, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { PressableScale, Stagger } from '../../components/motion';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { timeAgo } from '../../lib/format';
import { useOwnerStackNavigation } from '../../navigation/types';
import {
  fetchOwnerNotifications,
  markAllOwnerNotificationsRead,
  markOwnerNotificationRead,
  ownerNotificationTarget,
  type OwnerNotification,
} from '../../api/owner';

function kindLabel(n: OwnerNotification) {
  const trigger = n.payload?.trigger;
  const type = n.payload?.type;
  if (type === 'tenant_device_verification') return 'Device approval';
  if (trigger === 'COMPLAINT_UPDATE') return 'Complaint raised';
  if (trigger === 'CHECKIN') return 'Check-in';
  if (trigger === 'CHECKOUT') return 'Check-out';
  if (trigger === 'RENT_DUE_BEFORE' || trigger === 'RENT_DUE_AFTER' || trigger === 'PAYMENT_CONFIRMED') {
    return 'Payment';
  }
  if (trigger === 'MAINTENANCE') return 'Maintenance';
  return null;
}

export function OwnerNotificationsScreen() {
  const colors = useThemeColors();
  const stack = useOwnerStackNavigation();
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ['owner-notifications'],
    queryFn: fetchOwnerNotifications,
    refetchInterval: 45_000,
  });

  const markOne = useMutation({
    mutationFn: (id: string) => markOwnerNotificationRead(id),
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

  const rows = list.data ?? [];
  const unread = rows.filter((n) => !n.read_at).length;

  const openItem = (n: OwnerNotification) => {
    if (!n.read_at) markOne.mutate(n.notification_id);
    const target = ownerNotificationTarget(n);
    if (target.screen === 'OwnerComplaints') {
      stack.navigate('OwnerComplaints', { complaintId: target.complaintId });
    } else if (target.screen === 'OwnerPayments') {
      stack.navigate('OwnerTabs', { screen: 'OwnerPayments' });
    } else if (target.screen !== 'OwnerNotifications') {
      stack.navigate(target.screen);
    }
  };

  return (
    <Screen scroll refreshing={list.isRefetching} onRefresh={() => list.refetch()}>
      <ScreenHeader
        title="Notifications"
        subtitle={
          unread
            ? `${unread} unread — complaints open here so you can change status`
            : 'All caught up'
        }
        right={
          unread > 0 ? (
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
      />

      {list.isLoading ? (
        <Loader label="Loading…" />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="When a tenant raises a complaint or payment is due, it shows up here."
        />
      ) : (
        <Stagger stagger={45} initialDelay={30}>
          <Card padded={false} bordered>
            {rows.map((n, i) => {
              const kind = kindLabel(n);
              return (
                <PressableScale
                  key={n.notification_id}
                  style={[
                    styles.row,
                    i > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.lineSoft,
                    },
                    !n.read_at && { backgroundColor: colors.brandSoft },
                  ]}
                  onPress={() => openItem(n)}
                >
                  <View style={{ flex: 1 }}>
                    {kind ? (
                      <Text variant="overline" color={colors.warn} style={{ marginBottom: 2 }}>
                        {kind}
                      </Text>
                    ) : null}
                    <Text variant="label" color={colors.ink}>
                      {n.title}
                    </Text>
                    <Text variant="caption" color={colors.inkMuted} numberOfLines={3}>
                      {n.body}
                    </Text>
                  </View>
                  <Text variant="captionMuted" color={colors.inkFaint}>
                    {timeAgo(n.created_at)}
                  </Text>
                </PressableScale>
              );
            })}
          </Card>
        </Stagger>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.lg,
  },
});
