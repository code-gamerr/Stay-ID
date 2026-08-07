import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Badge, Card, Screen, Text } from '../../components/ui';
import { BrandMark } from '../../components/BrandMark';
import { FadeInUp, PressableScale, Stagger } from '../../components/motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { useOwnerNavigation, useOwnerStackNavigation } from '../../navigation/types';
import { useSessionStore } from '../../store/session';
import { appDialog } from '../../store/overlay';
import { fetchOwnerProfile, ownerLogout } from '../../api/owner';

type Item = {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  description?: string;
};

export function OwnerMoreScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const navigation = useOwnerNavigation();
  const stack = useOwnerStackNavigation();
  const clearSession = useSessionStore((s) => s.clearSession);
  const fallbackName = useSessionStore((s) => s.ownerFullName);
  const isSubOwner = useSessionStore((s) => s.isSubOwner);
  const profile = useQuery({
    queryKey: ['owner-profile'],
    queryFn: fetchOwnerProfile,
    enabled: !isSubOwner,
    retry: false,
  });
  const p = profile.data;

  const logout = async () => {
    const ok = await appDialog.confirm({
      title: 'Log out?',
      message: 'Are you sure you want to log out?',
      icon: 'log-out-outline',
      iconTone: 'danger',
      confirmLabel: 'Log out',
      cancelLabel: 'Cancel',
      danger: true,
    });
    if (!ok) return;
    try {
      await ownerLogout();
    } catch {
      /* clear anyway */
    }
    clearSession();
  };

  const groups: { title: string; items: Item[] }[] = [
    {
      title: 'Daily operations',
      items: [
        { label: 'Check in', icon: 'log-in-outline', description: 'Look up tenant and assign room', onPress: () => stack.navigate('OwnerCheckin') },
        { label: 'Check out', icon: 'log-out-outline', description: 'Complete stay exit', onPress: () => stack.navigate('OwnerCheckout') },
        { label: 'Pending check-ins', icon: 'time-outline', description: 'Reserved stays awaiting activation', onPress: () => stack.navigate('OwnerPendingCheckins') },
        { label: 'Register tenant', icon: 'person-add-outline', description: 'Aadhaar lookup + new identity', onPress: () => stack.navigate('OwnerRegisterTenant') },
        { label: 'Notifications', icon: 'notifications-outline', description: 'Stays, payments, devices', onPress: () => stack.navigate('OwnerNotifications') },
      ],
    },
    {
      title: 'Money',
      items: [
        { label: 'Payments', icon: 'card-outline', description: 'Collect & mark received', onPress: () => navigation.navigate('OwnerPayments') },
        { label: 'Payment summary', icon: 'stats-chart-outline', description: 'Tenant-wise dues report', onPress: () => stack.navigate('OwnerPaymentSummary') },
      ],
    },
    {
      title: 'Property & people',
      items: [
        { label: 'My properties', icon: 'business-outline', description: 'Property list', onPress: () => navigation.navigate('Properties') },
        { label: 'Rooms & occupancy', icon: 'bed-outline', description: 'Beds and current occupants', onPress: () => stack.navigate('OwnerRooms') },
        { label: 'Tenants', icon: 'people-outline', description: 'Active residents', onPress: () => navigation.navigate('Tenants') },
        { label: 'Stay history', icon: 'git-branch-outline', description: 'Past and current stays', onPress: () => stack.navigate('OwnerStayHistory') },
      ],
    },
    {
      title: 'Operations',
      items: [
        { label: 'Complaints', icon: 'alert-circle-outline', description: 'Tenant issues & status', onPress: () => stack.navigate('OwnerComplaints') },
        { label: 'Maintenance', icon: 'construct-outline', description: 'Repairs and tickets', onPress: () => stack.navigate('OwnerMaintenance') },
        { label: 'Announcements', icon: 'megaphone-outline', description: 'Broadcast to tenants', onPress: () => stack.navigate('OwnerAnnounce') },
      ],
    },
    {
      title: 'Account',
      items: [
        { label: 'Device security', icon: 'shield-checkmark-outline', description: 'Approve new tenant devices', onPress: () => stack.navigate('OwnerSecurity') },
        {
          label: 'Profile & settings',
          icon: 'settings-outline',
          description: isSubOwner ? 'Managed by primary owner' : 'Business profile & PIN',
          onPress: () => stack.navigate('OwnerSettings'),
        },
        {
          label: 'Support',
          icon: 'help-buoy-outline',
          description: 'Call nexStayIn help',
          onPress: () =>
            p?.support_phone
              ? Linking.openURL(`tel:${p.support_phone}`).catch(() => undefined)
              : void appDialog.alert({
                  title: 'Support',
                  message: 'Reach nexStayIn support from the web dashboard.',
                  icon: 'help-buoy-outline',
                  iconTone: 'brand',
                }),
        },
      ],
    },
  ];

  return (
    <Screen
      scroll
      padded={false}
      refreshing={profile.isRefetching}
      onRefresh={() => profile.refetch()}
      contentStyle={{
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        paddingBottom: 100 + Math.max(insets.bottom, 16),
        gap: spacing.xl,
      }}
    >
      <FadeInUp>
        <BrandMark size={36} />
        <Text variant="display" color={colors.ink} style={{ marginTop: spacing.md }}>
          More
        </Text>
        <Text variant="bodyMuted" color={colors.inkMuted}>
          Everything from the owner web dashboard, on your phone.
        </Text>
      </FadeInUp>

      <Card bordered>
        <View style={styles.headerRow}>
          <Avatar name={p?.full_name ?? fallbackName} size={64} />
          <View style={{ flex: 1 }}>
            <Text variant="h2" color={colors.ink} numberOfLines={1}>
              {p?.full_name ?? fallbackName ?? 'Owner'}
            </Text>
            {p?.business_name ? (
              <Text variant="bodyMuted" color={colors.inkMuted} numberOfLines={1}>
                {p.business_name}
              </Text>
            ) : null}
            <Badge
              label={
                isSubOwner
                  ? 'Sub-owner'
                  : p?.is_verified
                    ? 'Verified Owner'
                    : `${p?.property_count ?? 0} properties`
              }
              tone={p?.is_verified && !isSubOwner ? 'success' : 'brand'}
              style={{ marginTop: 6 }}
            />
          </View>
        </View>
      </Card>

      <Stagger stagger={70} initialDelay={40} style={{ gap: spacing['2xl'] }}>
        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text variant="overline" color={colors.inkFaint} style={styles.groupLabel}>
              {group.title}
            </Text>
            <Card padded={false} bordered>
              {group.items.map((item, i) => (
                <PressableScale key={item.label} onPress={item.onPress}>
                  <View
                    style={[
                      styles.row,
                      i > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.lineSoft,
                      },
                    ]}
                  >
                    <View style={[styles.rowIcon, { backgroundColor: colors.brandSoft }]}>
                      <Ionicons name={item.icon} size={20} color={colors.brand} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="body" color={colors.ink}>
                        {item.label}
                      </Text>
                      {item.description ? (
                        <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                          {item.description}
                        </Text>
                      ) : null}
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
                  </View>
                </PressableScale>
              ))}
            </Card>
          </View>
        ))}
      </Stagger>

      <PressableScale
        onPress={() => void logout()}
        style={[styles.logout, { backgroundColor: colors.dangerSoft }]}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text variant="label" color={colors.danger}>
          Log Out
        </Text>
      </PressableScale>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  group: { gap: spacing.sm },
  groupLabel: { marginLeft: 2, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
  },
});
