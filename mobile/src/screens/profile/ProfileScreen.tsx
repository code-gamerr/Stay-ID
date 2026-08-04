import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Avatar, Badge, Card, Screen, Text } from '../../components/ui';
import { FadeInUp, PressableScale, Stagger } from '../../components/motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { useAppNavigation } from '../../navigation/types';
import { useSessionStore } from '../../store/session';
import { appDialog } from '../../store/overlay';
import { fetchTenantMe, tenantLogout } from '../../api/queries';

type Item = {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  danger?: boolean;
};

export function ProfileScreen() {
  const colors = useThemeColors();
  const navigation = useAppNavigation();
  const clearSession = useSessionStore((s) => s.clearSession);
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });
  const profile = me.data?.profile;

  const logout = async () => {
    const ok = await appDialog.confirm({
      title: 'Log out?',
      message: 'You will need your phone and PIN to sign back in.',
      icon: 'log-out-outline',
      iconTone: 'danger',
      confirmLabel: 'Log out',
      cancelLabel: 'Stay signed in',
      danger: true,
    });
    if (!ok) return;
    try {
      await tenantLogout();
    } catch {
      // Still clear local session even if the API call fails
    }
    clearSession({ keepPhone: true });
  };

  const groups: { title: string; items: Item[] }[] = [
    {
      title: 'Account',
      items: [
        { label: 'Personal Information', icon: 'person-outline', onPress: () => navigation.navigate('PersonalInfo') },
        { label: 'My Documents', icon: 'document-text-outline', onPress: () => navigation.navigate('Documents') },
        { label: 'Payments', icon: 'card-outline', onPress: () => navigation.navigate('Tabs', { screen: 'Pay' }) },
        { label: 'Complaints', icon: 'alert-circle-outline', onPress: () => navigation.navigate('Complaints') },
        { label: 'My Identity', icon: 'qr-code-outline', onPress: () => navigation.navigate('StayId') },
      ],
    },
    {
      title: 'Preferences',
      items: [
        { label: 'Notifications', icon: 'notifications-outline', onPress: () => navigation.navigate('Notifications') },
        { label: 'Settings', icon: 'settings-outline', onPress: () => navigation.navigate('Settings') },
        { label: 'Help & Support', icon: 'help-buoy-outline', onPress: () => navigation.navigate('Support') },
      ],
    },
  ];

  return (
    <Screen scroll refreshing={me.isRefetching} onRefresh={() => me.refetch()}>
      <FadeInUp>
        <Text variant="display" style={styles.pageTitle}>
          Profile
        </Text>
      </FadeInUp>

      <Card animate>
        <View style={styles.headerRow}>
          <Avatar name={profile?.full_name} uri={profile?.profile_photo_url} size={64} />
          <View style={{ flex: 1 }}>
            <Text variant="h2" numberOfLines={1}>
              {profile?.full_name ?? '—'}
            </Text>
            <Text variant="bodyMuted">{profile?.phone ?? ''}</Text>
            <Badge
              label="Verified Resident"
              tone="success"
              leftIcon={<Ionicons name="checkmark-circle" size={12} color={colors.success} />}
              style={{ marginTop: 6 }}
            />
          </View>
        </View>
      </Card>

      <Stagger stagger={80} initialDelay={80} style={{ gap: spacing['2xl'] }}>
        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text variant="overline" style={styles.groupLabel}>
              {group.title}
            </Text>
            <Card padded={false}>
              {group.items.map((item, i) => (
                <PressableScale key={item.label} onPress={item.onPress}>
                  <View
                    style={[
                      styles.row,
                      i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineSoft },
                    ]}
                  >
                    <View style={[styles.rowIcon, { backgroundColor: colors.brandSoft }]}>
                      <Ionicons name={item.icon} size={20} color={colors.brand} />
                    </View>
                    <Text variant="body" style={{ flex: 1 }}>
                      {item.label}
                    </Text>
                    <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
                  </View>
                </PressableScale>
              ))}
            </Card>
          </View>
        ))}
      </Stagger>

      <PressableScale
        onPress={logout}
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
  pageTitle: { marginBottom: spacing.xs },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  group: { gap: spacing.sm },
  groupLabel: { marginLeft: 2 },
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
    marginTop: spacing.sm,
    borderRadius: radius.lg,
  },
});
