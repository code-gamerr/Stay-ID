import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { StayIdCard } from '../../components/StayIdCard';
import { AccountMenuDrawer } from '../../components/AccountMenuDrawer';
import { Avatar, Button, Card, IconTile, Loader, Screen, Text } from '../../components/ui';
import { PressableScale, Stagger } from '../../components/motion';
import { MeshBackground } from '../../components/motion/MeshBackground';
import { colors, radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { firstName, formatCurrency, formatDate, timeAgo } from '../../lib/format';
import { useAppNavigation } from '../../navigation/types';
import { usePrefsStore } from '../../store/prefs';
import { appDialog } from '../../store/overlay';
import {
  fetchTenantMe,
  fetchTenantNotifications,
  type TenantMe,
} from '../../api/queries';

const QUICK_ACTIONS = [
  { key: 'Payments', label: 'Payments', icon: 'card-outline' as const, tone: colors.brand, bg: colors.brandSoft },
  { key: 'Documents', label: 'Documents', icon: 'document-text-outline' as const, tone: colors.info, bg: colors.infoSoft },
  { key: 'Maintenance', label: 'Maintenance', icon: 'construct-outline' as const, tone: colors.warn, bg: colors.warnSoft },
  { key: 'Complaints', label: 'Complaints', icon: 'alert-circle-outline' as const, tone: colors.danger, bg: colors.dangerSoft },
];

function contactOwner(me: TenantMe) {
  const phone = me.owner_contact?.phone ?? me.owner_contact?.support_phone;
  if (!phone) {
    void appDialog.alert({
      title: 'Owner contact unavailable',
      message:
        'Your PG owner has not shared a contact number yet. Use Support to reach nexStayIn help.',
      icon: 'call-outline',
      iconTone: 'warn',
    });
    return;
  }
  void Linking.openURL(`tel:${phone}`).catch(() =>
    void appDialog.alert({
      title: 'Could not open dialer',
      message: phone,
      icon: 'alert-circle-outline',
      iconTone: 'danger',
    }),
  );
}

function formatStayId(identityUserId?: string | null) {
  const code = (identityUserId || '000000').replace(/-/g, '').slice(-6).toUpperCase();
  return `nexStayIn ${code}`;
}

export function HomeScreen() {
  const navigation = useAppNavigation();
  const themeColors = useThemeColors();
  const pushEnabled = usePrefsStore((s) => s.pushEnabled);
  const darkMode = usePrefsStore((s) => s.darkMode);
  const setDarkMode = usePrefsStore((s) => s.setDarkMode);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });
  const notifications = useQuery({
    queryKey: ['tenant-notifications'],
    queryFn: fetchTenantNotifications,
  });

  const horizontalPad = width < 360 ? spacing.lg : spacing['2xl'];
  const gridGap = width < 360 ? spacing.md : spacing.lg;
  const usableWidth = width - horizontalPad * 2;
  const colWidth = Math.floor((usableWidth - gridGap) / 2);

  const onQuickAction = (key: string) => {
    if (key === 'Complaints') navigation.navigate('Complaints');
    else if (key === 'Payments') navigation.navigate('Tabs', { screen: 'Pay' });
    else if (key === 'Documents') navigation.navigate('Documents');
    else if (key === 'Maintenance') navigation.navigate('Maintenance');
  };

  if (me.isLoading) {
    return (
      <Screen>
        <Loader label="Loading your stay…" />
      </Screen>
    );
  }

  if (me.isError || !me.data) {
    return (
      <Screen>
        <View style={styles.center}>
          <Text variant="title" center>
            Could not load your details
          </Text>
          <Text variant="bodyMuted" center style={{ marginTop: 6 }}>
            Check your connection and try again.
          </Text>
          <Button title="Retry" onPress={() => me.refetch()} style={{ marginTop: spacing.lg }} />
        </View>
      </Screen>
    );
  }

  const data: TenantMe = me.data;
  const { profile, billing_summary: billing } = data;
  const stay = profile.current_accommodation;
  const hasActiveStay = billing.has_active_stay || !!profile.active_stay;
  const pending = billing.current_balance.total_pending;
  const unread = pushEnabled
    ? (notifications.data ?? []).filter((n) => !n.read_at).length
    : 0;
  const recent = pushEnabled ? (notifications.data ?? []).slice(0, 4) : [];
  const stayIdNo = formatStayId(data.identity_user_id);

  return (
    <Screen
      scroll
      padded={false}
      refreshing={me.isRefetching}
      onRefresh={() => me.refetch()}
      contentStyle={{
        paddingHorizontal: horizontalPad,
        paddingTop: spacing.lg,
        paddingBottom: 88 + Math.max(insets.bottom, 16),
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
      }}
    >
      <MeshBackground variant="soft" />
      <Stagger
        stagger={50}
        initialDelay={16}
        style={{ gap: spacing['2xl'] + 4, width: '100%' }}
      >
        <View style={styles.header}>
          <PressableScale
            style={styles.greetRow}
            onPress={() => setMenuOpen(true)}
          >
            <Avatar name={profile.full_name} uri={profile.profile_photo_url} size={48} />
            <View style={{ flexShrink: 1 }}>
              <Text variant="caption" color={themeColors.inkMuted}>
                Hello,
              </Text>
              <View style={styles.nameRow}>
                <Text variant="title" numberOfLines={1} color={themeColors.ink} style={{ flexShrink: 1 }}>
                  {firstName(profile.full_name)}
                </Text>
                <Ionicons name="chevron-down" size={16} color={themeColors.inkFaint} />
              </View>
            </View>
          </PressableScale>
          <View style={styles.headerActions}>
            <PressableScale
              style={[
                styles.bell,
                { backgroundColor: themeColors.card, borderColor: themeColors.line },
              ]}
              onPress={() => setDarkMode(!darkMode)}
            >
              <Ionicons
                name={darkMode ? 'sunny-outline' : 'moon-outline'}
                size={20}
                color={themeColors.ink}
              />
            </PressableScale>
            <PressableScale
              style={[
                styles.bell,
                { backgroundColor: themeColors.card, borderColor: themeColors.line },
              ]}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications-outline" size={22} color={themeColors.ink} />
              {unread > 0 ? (
                <View style={[styles.bellDot, { borderColor: themeColors.card }]} />
              ) : null}
            </PressableScale>
          </View>
        </View>

        <StayIdCard
          stayId={stayIdNo}
          name={profile.full_name}
          verified
          onViewIdentity={() => navigation.navigate('StayId')}
        />

        <Card onPress={hasActiveStay ? () => navigation.navigate('PropertyDetails') : undefined} animate delay={40}>
          <View style={styles.rowBetween}>
            <Text variant="overline">{hasActiveStay ? 'Current Stay' : 'Welcome back'}</Text>
            {hasActiveStay ? (
              <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
            ) : null}
          </View>
          {stay ? (
            <View style={styles.stayRow}>
              <IconTile icon="business" size={48} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="title" numberOfLines={2}>
                  {stay.property_name}
                </Text>
                <Text variant="bodyMuted" numberOfLines={2}>
                  Room {stay.room_number ?? '—'}
                  {stay.city ? ` · ${stay.city}` : ''}
                </Text>
                {stay.checkin_at ? (
                  <Text variant="caption" style={{ marginTop: 4 }}>
                    Since {formatDate(stay.checkin_at)}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : (
            <Text variant="bodyMuted" style={{ marginTop: spacing.sm }}>
              No active stay right now. View your past stays and payments below.
            </Text>
          )}
          {hasActiveStay ? (
            <Button
              title="Contact Owner"
              variant="secondary"
              onPress={() => contactOwner(data)}
              style={{ marginTop: spacing.lg }}
              leftIcon={<Ionicons name="call-outline" size={16} color={colors.brand} />}
            />
          ) : null}
        </Card>

        <View style={[styles.quickGrid, { gap: gridGap }]}>
          {QUICK_ACTIONS.map((a) => (
            <PressableScale
              key={a.key}
              style={{ width: colWidth }}
              onPress={() => onQuickAction(a.key)}
            >
              <Card style={styles.quickCard}>
                <IconTile icon={a.icon} color={a.tone} background={a.bg} size={44} />
                <Text variant="label" style={{ marginTop: spacing.md }} numberOfLines={1}>
                  {a.label}
                </Text>
              </Card>
            </PressableScale>
          ))}
        </View>

        <Card animate delay={80}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, minWidth: 0, paddingRight: spacing.md }}>
              <Text variant="overline">{pending > 0 ? 'Total Due' : 'All settled'}</Text>
              <Text variant="display" style={{ marginTop: 4 }} numberOfLines={1} adjustsFontSizeToFit>
                {formatCurrency(pending)}
              </Text>
              {billing.next_month ? (
                <Text variant="caption" style={{ marginTop: 4 }}>
                  Next rent {formatCurrency(billing.next_month.amount)} · due{' '}
                  {billing.next_month.due_date}
                </Text>
              ) : null}
            </View>
            <IconTile icon="wallet-outline" size={48} />
          </View>
          <Button
            title={hasActiveStay && pending > 0 ? 'Pay Now' : 'View payments'}
            onPress={() => navigation.navigate('Tabs', { screen: 'Pay' })}
            style={{ marginTop: spacing.lg }}
            rightIcon={<Ionicons name="arrow-forward" size={16} color={colors.white} />}
          />
        </Card>

        <View style={styles.rowBetween}>
          <Text variant="title">Recent Activity</Text>
          <PressableScale onPress={() => navigation.navigate('Notifications')} hitSlop={8}>
            <Text variant="label" color={colors.brand}>
              View All
            </Text>
          </PressableScale>
        </View>
        <Card padded={false} animate delay={100}>
          {recent.length === 0 ? (
            <View style={styles.emptyRow}>
              <Text variant="bodyMuted">No recent activity yet.</Text>
            </View>
          ) : (
            recent.map((n, i) => (
              <View key={n.notification_id} style={[styles.activityRow, i > 0 && styles.divider]}>
                <IconTile
                  icon="notifications-outline"
                  size={40}
                  color={colors.brand}
                  background={colors.brandSoft}
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="label" numberOfLines={1}>
                    {n.title}
                  </Text>
                  <Text variant="caption" numberOfLines={2}>
                    {n.body}
                  </Text>
                </View>
                <Text variant="captionMuted">{timeAgo(n.created_at)}</Text>
              </View>
            ))
          )}
        </Card>
      </Stagger>

      <AccountMenuDrawer visible={menuOpen} onClose={() => setMenuOpen(false)} me={data} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', paddingVertical: spacing['4xl'] },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 52,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  greetRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bell: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.notificationDot,
    borderWidth: 1.5,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  quickCard: {
    alignItems: 'flex-start',
    minHeight: 112,
    paddingVertical: spacing.lg,
    justifyContent: 'space-between',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    minHeight: 72,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineSoft,
  },
  emptyRow: { padding: spacing.xl, alignItems: 'center' },
});
