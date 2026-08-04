import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Badge, Button, Card, EmptyState, Input, Loader, Screen, Text } from '../../components/ui';
import { FadeInUp, PressableScale, Stagger } from '../../components/motion';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatCurrency, formatDate, titleCase } from '../../lib/format';
import { useOwnerStackNavigation } from '../../navigation/types';
import { fetchOwnerStays, type OwnerStayRow } from '../../api/owner';

export function OwnerTenantsScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const stack = useOwnerStackNavigation();
  const stays = useQuery({ queryKey: ['owner-stays'], queryFn: () => fetchOwnerStays() });
  const [search, setSearch] = useState('');

  const active = useMemo(
    () => (stays.data ?? []).filter((s) => s.status?.toUpperCase() === 'ACTIVE'),
    [stays.data],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return active;
    return active.filter(
      (s) =>
        s.full_name?.toLowerCase().includes(q) ||
        s.phone?.includes(q) ||
        s.room_number?.toLowerCase().includes(q) ||
        s.property_name?.toLowerCase().includes(q),
    );
  }, [active, search]);

  const call = (phone: string) => Linking.openURL(`tel:${phone}`).catch(() => undefined);

  return (
    <Screen
      scroll
      padded={false}
      refreshing={stays.isRefetching}
      onRefresh={() => stays.refetch()}
      contentStyle={{
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        paddingBottom: 100 + Math.max(insets.bottom, 16),
        gap: spacing.xl,
      }}
    >
      <FadeInUp>
        <View style={styles.headRow}>
          <View style={{ flex: 1 }}>
            <Text variant="display" color={colors.ink}>
              Tenants
            </Text>
            <Text variant="bodyMuted" color={colors.inkMuted}>
              {active.length} active resident{active.length === 1 ? '' : 's'}
            </Text>
          </View>
          <Button
            title="Add"
            size="sm"
            fullWidth={false}
            onPress={() => stack.navigate('OwnerRegisterTenant')}
          />
        </View>
      </FadeInUp>

      <Input
        placeholder="Search by name, phone, room…"
        value={search}
        onChangeText={setSearch}
        leftIcon={<Ionicons name="search-outline" size={18} color={colors.inkFaint} />}
      />

      {stays.isLoading ? (
        <Loader />
      ) : filtered.length === 0 ? (
        <Card bordered>
          <EmptyState
            icon="people-outline"
            title={active.length === 0 ? 'No active tenants' : 'No matches'}
            description={
              active.length === 0
                ? 'Register a tenant or check them into a room.'
                : 'Try a different search.'
            }
          />
          {active.length === 0 ? (
            <Button
              title="Register tenant"
              onPress={() => stack.navigate('OwnerRegisterTenant')}
              style={{ marginTop: spacing.lg }}
            />
          ) : null}
        </Card>
      ) : (
        <Stagger stagger={55} initialDelay={40} style={styles.list}>
          {filtered.map((t: OwnerStayRow) => (
            <PressableScale
              key={t.stay_id}
              onPress={() => stack.navigate('OwnerTenantDetail', { userId: t.user_id, stayId: t.stay_id })}
            >
              <Card style={styles.item} bordered>
                <Avatar name={t.full_name} size={46} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="label" color={colors.ink} numberOfLines={1}>
                    {t.full_name}
                  </Text>
                  <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                    {t.property_name} · Room {t.room_number}
                  </Text>
                  <View style={styles.metaRow}>
                    <Badge label={titleCase(t.status)} tone="success" />
                    {t.monthly_rent ? (
                      <Text variant="captionMuted" color={colors.inkFaint}>
                        {formatCurrency(t.monthly_rent)}/mo
                      </Text>
                    ) : null}
                    <Text variant="captionMuted" color={colors.inkFaint}>
                      Since {formatDate(t.checkin_at)}
                    </Text>
                  </View>
                </View>
                {t.phone ? (
                  <PressableScale
                    style={[styles.callBtn, { backgroundColor: colors.brandSoft }]}
                    onPress={() => call(t.phone)}
                    hitSlop={8}
                  >
                    <Ionicons name="call" size={18} color={colors.brand} />
                  </PressableScale>
                ) : null}
              </Card>
            </PressableScale>
          ))}
        </Stagger>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  list: { gap: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4, flexWrap: 'wrap' },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
