import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Badge, Card, EmptyState, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { PressableScale, Stagger } from '../../components/motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatDate, titleCase } from '../../lib/format';
import { useOwnerStackNavigation } from '../../navigation/types';
import { fetchOwnerStays } from '../../api/owner';

type Filter = 'ALL' | 'ACTIVE' | 'COMPLETED' | 'CHECKOUT_PENDING';

export function OwnerStayHistoryScreen() {
  const colors = useThemeColors();
  const stack = useOwnerStackNavigation();
  const [filter, setFilter] = useState<Filter>('ALL');
  const stays = useQuery({ queryKey: ['owner-stays', 'history'], queryFn: () => fetchOwnerStays() });

  const rows = useMemo(() => {
    const all = stays.data ?? [];
    if (filter === 'ALL') return all;
    return all.filter((s) => (s.status ?? '').toUpperCase() === filter);
  }, [stays.data, filter]);

  const filters: Filter[] = ['ALL', 'ACTIVE', 'CHECKOUT_PENDING', 'COMPLETED'];

  return (
    <Screen scroll refreshing={stays.isRefetching} onRefresh={() => stays.refetch()}>
      <ScreenHeader title="Stay history" subtitle="All stays across your properties." />

      <View style={styles.chips}>
        {filters.map((f) => {
          const on = filter === f;
          return (
            <PressableScale
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.chip,
                {
                  backgroundColor: on ? colors.brand : colors.surfaceRaised,
                  borderColor: on ? colors.brand : colors.line,
                },
              ]}
            >
              <Text variant="caption" weight="semibold" color={on ? '#FFF' : colors.inkMuted}>
                {f === 'ALL' ? 'All' : titleCase(f)}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {stays.isLoading ? (
        <Loader />
      ) : rows.length === 0 ? (
        <Card bordered>
          <EmptyState icon="time-outline" title="No stays" />
        </Card>
      ) : (
        <Stagger stagger={35} style={{ gap: spacing.md }}>
          {rows.map((s) => (
            <PressableScale
              key={s.stay_id}
              onPress={() => stack.navigate('OwnerTenantDetail', { userId: s.user_id, stayId: s.stay_id })}
            >
              <Card bordered>
                <View style={styles.head}>
                  <Text variant="label" color={colors.ink} style={{ flex: 1 }}>
                    {s.full_name}
                  </Text>
                  <Badge label={titleCase(s.status)} tone={s.status === 'ACTIVE' ? 'success' : 'neutral'} />
                </View>
                <Text variant="caption" color={colors.inkMuted}>
                  {s.property_name} · Room {s.room_number}
                </Text>
                <Text variant="captionMuted" color={colors.inkFaint}>
                  Since {formatDate(s.checkin_at)}
                </Text>
              </Card>
            </PressableScale>
          ))}
        </Stagger>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
