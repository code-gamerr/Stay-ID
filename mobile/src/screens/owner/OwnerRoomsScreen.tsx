import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { StyleSheet, View } from 'react-native';
import { Badge, Card, EmptyState, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { PressableScale, Stagger } from '../../components/motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatCurrency, formatDate, titleCase } from '../../lib/format';
import { useOwnerStackNavigation, type OwnerStackParamList } from '../../navigation/types';
import { fetchOwnerProperties, fetchOwnerRoomsDetailed } from '../../api/owner';

export function OwnerRoomsScreen() {
  const colors = useThemeColors();
  const stack = useOwnerStackNavigation();
  const route = useRoute<RouteProp<OwnerStackParamList, 'OwnerRooms'>>();
  const properties = useQuery({ queryKey: ['owner-properties'], queryFn: fetchOwnerProperties });
  const [propertyId, setPropertyId] = useState(route.params?.propertyId ?? '');

  useEffect(() => {
    if (!propertyId && properties.data?.[0]?.propertyId) {
      setPropertyId(properties.data[0].propertyId);
    }
  }, [properties.data, propertyId]);

  const rooms = useQuery({
    queryKey: ['owner-rooms-detailed', propertyId],
    queryFn: () => fetchOwnerRoomsDetailed(propertyId),
    enabled: Boolean(propertyId),
  });

  const rows = rooms.data ?? [];

  return (
    <Screen scroll refreshing={rooms.isRefetching} onRefresh={() => rooms.refetch()}>
      <ScreenHeader title="Rooms & occupancy" subtitle="Live beds/occupants per property — same data as web." />

      <View style={styles.chips}>
        {(properties.data ?? []).map((p) => {
          const on = propertyId === p.propertyId;
          return (
            <PressableScale
              key={p.propertyId}
              onPress={() => setPropertyId(p.propertyId)}
              style={[
                styles.chip,
                {
                  backgroundColor: on ? colors.brandSoft : colors.surfaceRaised,
                  borderColor: on ? colors.brand : colors.line,
                },
              ]}
            >
              <Text variant="caption" weight="semibold" color={on ? colors.brand : colors.inkMuted}>
                {p.propertyName}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {!propertyId || rooms.isLoading ? (
        <Loader label="Loading rooms…" />
      ) : rows.length === 0 ? (
        <Card bordered>
          <EmptyState icon="bed-outline" title="No rooms" description="Add rooms from the web dashboard." />
        </Card>
      ) : (
        <Stagger stagger={40} style={{ gap: spacing.md }}>
          {rows.map((r) => (
            <Card key={r.roomId} bordered>
              <View style={styles.head}>
                <Text variant="title" color={colors.ink}>
                  Room {r.roomNumber}
                </Text>
                <Badge
                  label={`${r.occupiedCount}/${r.capacity}`}
                  tone={r.occupiedCount >= r.capacity ? 'warn' : 'success'}
                />
              </View>
              <Text variant="caption" color={colors.inkMuted}>
                {formatCurrency(r.monthlyRent)}/mo · Deposit {formatCurrency(r.depositAmount)} ·{' '}
                {r.bedCount} bed{r.bedCount === 1 ? '' : 's'} · {titleCase(r.status)}
              </Text>
              {r.occupants?.length ? (
                <View style={styles.occupants}>
                  {r.occupants.map((o) => (
                    <PressableScale
                      key={o.stayId}
                      onPress={() => stack.navigate('OwnerTenantDetail', { userId: o.userId, stayId: o.stayId })}
                    >
                      <View style={[styles.occRow, { backgroundColor: colors.surfaceRaised }]}>
                        <View style={{ flex: 1 }}>
                          <Text variant="label" color={colors.ink}>
                            {o.fullName}
                          </Text>
                          <Text variant="captionMuted" color={colors.inkFaint}>
                            Since {formatDate(o.checkinAt)} · {titleCase(o.status)}
                          </Text>
                        </View>
                      </View>
                    </PressableScale>
                  ))}
                </View>
              ) : (
                <Text variant="caption" color={colors.success} style={{ marginTop: spacing.sm }}>
                  Vacant
                </Text>
              )}
            </Card>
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
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  occupants: { marginTop: spacing.md, gap: spacing.sm },
  occRow: { padding: spacing.md, borderRadius: radius.lg },
});
