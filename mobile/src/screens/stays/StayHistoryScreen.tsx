import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Badge, Button, Card, EmptyState, Loader, Screen, Text } from '../../components/ui';
import { FadeInUp, Stagger } from '../../components/motion';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatDate, titleCase } from '../../lib/format';
import { useAppNavigation } from '../../navigation/types';
import {
  fetchTenantAccommodationHistory,
  type TenantStayHistoryItem,
} from '../../api/queries';

function statusTone(status: string): 'success' | 'brand' | 'neutral' {
  const s = status.toUpperCase();
  if (s.includes('ACTIVE') || s.includes('CURRENT')) return 'success';
  if (s.includes('PENDING')) return 'brand';
  return 'neutral';
}

export function StayHistoryScreen() {
  const colors = useThemeColors();
  const navigation = useAppNavigation();
  const history = useQuery({
    queryKey: ['tenant-accommodation-history'],
    queryFn: fetchTenantAccommodationHistory,
  });

  const items: TenantStayHistoryItem[] = history.data?.history ?? [];

  return (
    <Screen scroll refreshing={history.isRefetching} onRefresh={() => history.refetch()}>
      <FadeInUp>
        <View style={styles.head}>
          <View style={styles.headText}>
            <Text variant="display" color={colors.ink}>
              Stays
            </Text>
            <Text variant="bodyMuted" color={colors.inkMuted}>
              Your complete stay journey, in one place.
            </Text>
          </View>
          <Button
            title="Add stay"
            size="sm"
            fullWidth={false}
            onPress={() => navigation.navigate('AddStay')}
            leftIcon={<Ionicons name="add" size={16} color="#FFFFFF" />}
          />
        </View>
      </FadeInUp>

      {history.isLoading ? (
        <Loader />
      ) : items.length === 0 ? (
        <Card animate bordered>
          <EmptyState
            icon="bed-outline"
            title="No stays yet"
            description="Once your PG owner checks you in, your stays will appear here as a timeline."
          />
          <Button
            title="How to add a stay"
            variant="secondary"
            onPress={() => navigation.navigate('AddStay')}
            style={{ marginTop: spacing.md }}
          />
        </Card>
      ) : (
        <Stagger stagger={70} initialDelay={60} style={styles.list}>
          {items.map((item) => {
            const active = !item.checkout_completed_at;
            const location =
              [item.city, item.state].filter(Boolean).join(', ') || item.property_type_label || 'Stay';

            return (
              <Card
                key={item.stay_id}
                bordered
                style={styles.card}
                onPress={active ? () => navigation.navigate('PropertyDetails') : undefined}
              >
                <View style={styles.cardTop}>
                  <View style={styles.titleBlock}>
                    <View style={styles.titleRow}>
                      <Ionicons name="business-outline" size={18} color={colors.brand} />
                      <Text variant="title" color={colors.ink} numberOfLines={2} style={styles.title}>
                        {item.property_name}
                      </Text>
                    </View>
                    <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                      {location}
                    </Text>
                  </View>
                  <Badge label={titleCase(item.status)} tone={statusTone(item.status)} />
                </View>

                <View style={[styles.metaGrid, { borderTopColor: colors.lineSoft }]}>
                  <Meta label="Room" value={item.room_number || '—'} colors={colors} />
                  <Meta label="From" value={formatDate(item.checkin_at) || '—'} colors={colors} />
                  <Meta
                    label="To"
                    value={
                      item.checkout_completed_at
                        ? formatDate(item.checkout_completed_at) || '—'
                        : 'Present'
                    }
                    colors={colors}
                  />
                </View>

                {active ? (
                  <View style={styles.footer}>
                    <Text variant="caption" color={colors.brand}>
                      View property details
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.brand} />
                  </View>
                ) : null}
              </Card>
            );
          })}
        </Stagger>
      )}
    </Screen>
  );
}

function Meta({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useThemeColors>;
}) {
  return (
    <View style={styles.metaItem}>
      <Text variant="captionMuted" color={colors.inkFaint}>
        {label}
      </Text>
      <Text variant="label" color={colors.ink} numberOfLines={2} style={styles.metaValue}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  headText: { flex: 1, gap: 4, minWidth: 0 },
  list: {
    width: '100%',
    gap: spacing.md,
  },
  card: {
    width: '100%',
    marginBottom: 0,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  metaGrid: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  metaItem: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  metaValue: {
    lineHeight: 18,
  },
  footer: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
