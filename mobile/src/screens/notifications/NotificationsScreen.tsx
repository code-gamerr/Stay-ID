import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Card, EmptyState, IconTile, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { FadeInUp, PressableScale, Stagger } from '../../components/motion';
import { colors, spacing } from '../../theme';
import { timeAgo } from '../../lib/format';
import { usePrefsStore } from '../../store/prefs';
import {
  fetchTenantNotifications,
  markNotificationRead,
  type TenantNotification,
} from '../../api/queries';

function iconFor(n: TenantNotification): React.ComponentProps<typeof Ionicons>['name'] {
  const type = n.payload?.type ?? '';
  if (type.includes('payment') || n.title.toLowerCase().includes('payment')) return 'card-outline';
  if (type.includes('complaint') || type.includes('maintenance')) return 'construct-outline';
  if (type.includes('announcement')) return 'megaphone-outline';
  return 'notifications-outline';
}

export function NotificationsScreen() {
  const queryClient = useQueryClient();
  const pushEnabled = usePrefsStore((s) => s.pushEnabled);
  const notifications = useQuery({
    queryKey: ['tenant-notifications'],
    queryFn: fetchTenantNotifications,
  });

  const markRead = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenant-notifications'] }),
  });

  const markAllRead = () => {
    (notifications.data ?? [])
      .filter((n) => !n.read_at)
      .forEach((n) => markRead.mutate(n.notification_id));
  };

  const items = notifications.data ?? [];
  const hasUnread = items.some((n) => !n.read_at);

  return (
    <Screen scroll padded={false} refreshing={notifications.isRefetching} onRefresh={() => notifications.refetch()}>
      <View style={styles.padded}>
        <FadeInUp>
          <ScreenHeader
            title="Notifications"
            right={
              hasUnread ? (
                <PressableScale onPress={markAllRead} hitSlop={8}>
                  <Text variant="caption" color={colors.brand} weight="semibold">
                    Mark all read
                  </Text>
                </PressableScale>
              ) : undefined
            }
          />
        </FadeInUp>
      </View>

      {notifications.isLoading ? (
        <Loader />
      ) : !pushEnabled ? (
        <View style={styles.padded}>
          <Card animate>
            <EmptyState
              icon="notifications-off-outline"
              title="Notifications muted"
              description="Turn notifications back on in Settings to show badges and alerts on Home."
            />
          </Card>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.padded}>
          <Card animate>
            <EmptyState
              icon="notifications-off-outline"
              title="You're all caught up"
              description="Payment reminders, maintenance updates and announcements will show up here."
            />
          </Card>
        </View>
      ) : (
        <Stagger stagger={55} initialDelay={40} style={[styles.padded, styles.list]}>
          {items.map((n) => (
            <PressableScale
              key={n.notification_id}
              onPress={() => !n.read_at && markRead.mutate(n.notification_id)}
            >
              <Card style={[styles.item, !n.read_at && styles.unread]}>
                <IconTile
                  icon={iconFor(n)}
                  size={42}
                  color={n.read_at ? colors.inkMuted : colors.brand}
                  background={n.read_at ? colors.lineSoft : colors.brandSoft}
                />
                <View style={{ flex: 1 }}>
                  <View style={styles.itemHead}>
                    <Text variant="label" style={{ flex: 1 }} numberOfLines={1}>
                      {n.title}
                    </Text>
                    <Text variant="captionMuted">{timeAgo(n.created_at)}</Text>
                  </View>
                  <Text variant="caption" numberOfLines={2} style={{ marginTop: 2 }}>
                    {n.body}
                  </Text>
                </View>
                {!n.read_at ? <View style={styles.dot} /> : null}
              </Card>
            </PressableScale>
          ))}
        </Stagger>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacing.lg },
  list: { gap: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  unread: { borderColor: colors.brandSoft, backgroundColor: colors.brandSofter },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand },
});
