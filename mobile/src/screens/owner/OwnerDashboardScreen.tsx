import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Card, IconTile, Loader, Screen, Text } from '../../components/ui';
import { FadeInUp, PressableScale } from '../../components/motion';
import { MeshBackground } from '../../components/motion/MeshBackground';
import { OwnerNotificationBell } from '../../components/owner/OwnerNotificationBell';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { firstName, titleCase } from '../../lib/format';
import { usePrefsStore } from '../../store/prefs';
import { useSessionStore } from '../../store/session';
import {
  fetchOpenComplaintsCount,
  fetchOwnerDashboard,
  type OwnerDashboardStats,
} from '../../api/owner';
import { useOwnerNavigation, useOwnerStackNavigation } from '../../navigation/types';

type StatKey = keyof Pick<
  OwnerDashboardStats,
  'totalTenants' | 'activeTenants' | 'vacantRooms' | 'pendingCheckins'
>;

const STAT_DEFS: {
  key: StatKey;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  tone: 'brand' | 'info' | 'success' | 'warn';
}[] = [
  { key: 'activeTenants', label: 'Active tenants', icon: 'people', tone: 'brand' },
  { key: 'totalTenants', label: 'Total tenants', icon: 'person', tone: 'info' },
  { key: 'vacantRooms', label: 'Vacant rooms', icon: 'bed', tone: 'success' },
  { key: 'pendingCheckins', label: 'Pending check-ins', icon: 'time', tone: 'warn' },
];

function toneFor(tone: string): 'warn' | 'danger' | 'brand' | 'success' {
  const t = tone.toLowerCase();
  if (t.includes('danger') || t.includes('error') || t.includes('high')) return 'danger';
  if (t.includes('warn') || t.includes('due')) return 'warn';
  if (t.includes('success') || t.includes('ok')) return 'success';
  return 'brand';
}

export function OwnerDashboardScreen() {
  const colors = useThemeColors();
  const navigation = useOwnerNavigation();
  const stack = useOwnerStackNavigation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const ownerName = useSessionStore((s) => s.ownerFullName);
  const business = useSessionStore((s) => s.ownerBusinessName);
  const darkMode = usePrefsStore((s) => s.darkMode);
  const setDarkMode = usePrefsStore((s) => s.setDarkMode);
  const dashboard = useQuery({ queryKey: ['owner-dashboard'], queryFn: () => fetchOwnerDashboard() });
  const openComplaints = useQuery({
    queryKey: ['owner-complaints-open-count'],
    queryFn: fetchOpenComplaintsCount,
    refetchInterval: 60_000,
  });

  const data = dashboard.data;
  const pad = width < 360 ? spacing.lg : spacing.xl;
  const gap = spacing.md;
  const usable = width - pad * 2;
  const colWidth = Math.floor((usable - gap) / 2);

  const toneColor = (tone: (typeof STAT_DEFS)[number]['tone']) => {
    if (tone === 'info') return { fg: colors.info, bg: colors.infoSoft };
    if (tone === 'success') return { fg: colors.success, bg: colors.successSoft };
    if (tone === 'warn') return { fg: colors.warn, bg: colors.warnSoft };
    return { fg: colors.brand, bg: colors.brandSoft };
  };

  return (
    <Screen
      scroll
      padded={false}
      refreshing={dashboard.isRefetching}
      onRefresh={() => dashboard.refetch()}
      contentStyle={{
        paddingHorizontal: pad,
        paddingTop: spacing.lg,
        paddingBottom: 100 + Math.max(insets.bottom, 16),
        gap: spacing['2xl'],
      }}
    >
      <MeshBackground variant="soft" />

      <FadeInUp>
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 0, paddingRight: spacing.md }}>
            <Text variant="caption" color={colors.inkMuted}>
              Welcome back,
            </Text>
            <Text variant="h1" color={colors.ink} numberOfLines={1}>
              {ownerName ? firstName(ownerName) : 'Owner'}
            </Text>
            {business ? (
              <Text variant="bodyMuted" color={colors.inkMuted} numberOfLines={1}>
                {business}
              </Text>
            ) : null}
          </View>
          <View style={styles.headerActions}>
            <PressableScale
              onPress={() => setDarkMode(!darkMode)}
              style={[styles.themeBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <Ionicons name={darkMode ? 'sunny-outline' : 'moon-outline'} size={18} color={colors.ink} />
            </PressableScale>
            <OwnerNotificationBell />
          </View>
        </View>
      </FadeInUp>

      {/* Quick actions — 2×2 so labels never clip */}
      <View style={[styles.actions, { gap }]}>
        <View style={{ width: colWidth }}>
          <ActionTile
            label="Check in"
            icon="log-in-outline"
            color={colors.brand}
            background={colors.brandSoft}
            cardBg={colors.card}
            border={colors.line}
            onPress={() => stack.navigate('OwnerCheckin')}
          />
        </View>
        <View style={{ width: colWidth }}>
          <ActionTile
            label="Check out"
            icon="log-out-outline"
            color={colors.warn}
            background={colors.warnSoft}
            cardBg={colors.card}
            border={colors.line}
            onPress={() => stack.navigate('OwnerCheckout')}
          />
        </View>
        <View style={{ width: colWidth }}>
          <ActionTile
            label="Complaints"
            icon="alert-circle-outline"
            color={colors.danger}
            background={colors.dangerSoft}
            cardBg={colors.card}
            border={colors.line}
            onPress={() => stack.navigate('OwnerComplaints')}
            badge={openComplaints.data?.count}
          />
        </View>
        <View style={{ width: colWidth }}>
          <ActionTile
            label="Collect"
            icon="cash-outline"
            color={colors.success}
            background={colors.successSoft}
            cardBg={colors.card}
            border={colors.line}
            onPress={() => navigation.navigate('OwnerPayments')}
          />
        </View>
      </View>

      {(openComplaints.data?.count ?? 0) > 0 ? (
        <PressableScale onPress={() => stack.navigate('OwnerComplaints')}>
          <Card bordered style={{ borderColor: colors.warn, backgroundColor: colors.warnSoft }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="overline" color={colors.warn}>
                  New tenant complaints
                </Text>
                <Text variant="title" color={colors.ink}>
                  {openComplaints.data?.count} open
                </Text>
                <Text variant="caption" color={colors.inkMuted}>
                  Tap to review and set Open / Pending / Resolved / Closed
                </Text>
              </View>
              <IconTile icon="alert-circle" size={44} color={colors.warn} background={colors.card} />
            </View>
          </Card>
        </PressableScale>
      ) : null}

      {dashboard.isLoading ? (
        <Loader label="Loading dashboard…" />
      ) : !data ? (
        <Card>
          <Text variant="title" center color={colors.ink}>
            Could not load dashboard
          </Text>
        </Card>
      ) : (
        <>
          <View style={[styles.grid, { gap }]}>
            {STAT_DEFS.map((s) => {
              const t = toneColor(s.tone);
              return (
                <View key={s.key} style={{ width: colWidth }}>
                  <Card style={styles.statCard} bordered>
                    <IconTile icon={s.icon} color={t.fg} background={t.bg} size={40} />
                    <Text variant="display" color={colors.ink} style={{ marginTop: spacing.sm }}>
                      {data[s.key] ?? 0}
                    </Text>
                    <Text
                      variant="caption"
                      color={colors.inkMuted}
                      numberOfLines={2}
                      style={styles.statLabel}
                    >
                      {s.label}
                    </Text>
                  </Card>
                </View>
              );
            })}
          </View>

          <Card bordered>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="overline" color={colors.inkFaint}>
                  Occupancy
                </Text>
                <Text variant="display" color={colors.ink} style={{ marginTop: 2 }}>
                  {Math.round(data.occupancyRate ?? 0)}%
                </Text>
              </View>
              <IconTile icon="pie-chart" size={48} color={colors.brand} background={colors.brandSoft} />
            </View>
            <View style={[styles.barTrack, { backgroundColor: colors.lineSoft }]}>
              <View
                style={[
                  styles.barFill,
                  {
                    backgroundColor: colors.brand,
                    width: `${Math.min(100, Math.max(0, data.occupancyRate ?? 0))}%`,
                  },
                ]}
              />
            </View>
          </Card>

          {data.alerts?.length ? (
            <Card bordered>
              <Text variant="overline" color={colors.inkFaint} style={{ marginBottom: spacing.sm }}>
                Alerts
              </Text>
              {data.alerts.map((a, i) => (
                <View key={i} style={styles.alertRow}>
                  <Badge label="!" tone={toneFor(a.tone)} />
                  <Text variant="body" color={colors.ink} style={{ flex: 1 }}>
                    {a.text}
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}

          {(data.pendingCheckins ?? 0) > 0 ? (
            <PressableScale onPress={() => stack.navigate('OwnerPendingCheckins')}>
              <Card bordered>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text variant="overline" color={colors.inkFaint}>
                      Pending check-ins
                    </Text>
                    <Text variant="title" color={colors.ink}>
                      {data.pendingCheckins} waiting
                    </Text>
                  </View>
                  <Text variant="label" color={colors.brand}>
                    Review
                  </Text>
                </View>
              </Card>
            </PressableScale>
          ) : null}

          <View style={styles.rowBetween}>
            <Text variant="title" color={colors.ink}>
              Recent Payments
            </Text>
            <PressableScale onPress={() => navigation.navigate('OwnerPayments')}>
              <Text variant="label" color={colors.brand}>
                View all
              </Text>
            </PressableScale>
          </View>
          <Card padded={false} bordered>
            {(data.recentPayments ?? []).length === 0 ? (
              <View style={styles.emptyRow}>
                <Text variant="bodyMuted" color={colors.inkMuted}>
                  No recent payments.
                </Text>
              </View>
            ) : (
              data.recentPayments.map((p, i) => (
                <View
                  key={i}
                  style={[
                    styles.payRow,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineSoft },
                  ]}
                >
                  <IconTile
                    icon="cash-outline"
                    size={40}
                    color={colors.success}
                    background={colors.successSoft}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="label" color={colors.ink} numberOfLines={1}>
                      {p.tenant}
                    </Text>
                    <Text variant="caption" color={colors.inkMuted}>
                      {titleCase(p.status)}
                    </Text>
                  </View>
                  <Text variant="label" color={colors.ink}>
                    {p.amount}
                  </Text>
                </View>
              ))
            )}
          </Card>

          {data.recentActivity?.length ? (
            <>
              <Text variant="title" color={colors.ink}>
                Recent Activity
              </Text>
              <Card padded={false} bordered>
                {data.recentActivity.map((a, i) => (
                  <View
                    key={i}
                    style={[
                      styles.payRow,
                      i > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.lineSoft,
                      },
                    ]}
                  >
                    <IconTile icon="pulse-outline" size={40} />
                    <Text variant="body" color={colors.ink} style={{ flex: 1 }}>
                      {a.text}
                    </Text>
                    <Text variant="captionMuted" color={colors.inkFaint}>
                      {a.time}
                    </Text>
                  </View>
                ))}
              </Card>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function ActionTile({
  label,
  icon,
  color,
  background,
  cardBg,
  border,
  onPress,
  badge,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  background: string;
  cardBg: string;
  border: string;
  onPress: () => void;
  badge?: number;
}) {
  const theme = useThemeColors();
  return (
    <PressableScale
      onPress={onPress}
      style={[styles.action, { backgroundColor: cardBg, borderColor: border }]}
    >
      <View>
        <IconTile icon={icon} size={40} color={color} background={background} />
        {badge && badge > 0 ? (
          <View style={[styles.actionBadge, { backgroundColor: theme.danger, borderColor: cardBg }]}>
            <Text variant="caption" weight="bold" color="#FFF" style={{ fontSize: 10, lineHeight: 12 }}>
              {badge > 99 ? '99+' : String(badge)}
            </Text>
          </View>
        ) : null}
      </View>
      <Text variant="label" color={color} style={styles.actionLabel} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  themeBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },
  action: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.sm,
    minHeight: 100,
  },
  actionLabel: {
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  actionBadge: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statCard: {
    width: '100%',
    alignItems: 'flex-start',
    minHeight: 132,
  },
  statLabel: {
    marginTop: 4,
    width: '100%',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  barTrack: {
    height: 8,
    borderRadius: radius.full,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  barFill: { height: 8, borderRadius: radius.full },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  emptyRow: { padding: spacing.xl, alignItems: 'center' },
});
