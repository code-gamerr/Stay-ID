import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Badge, Button, Card, EmptyState, IconTile, Loader, Screen, Text } from '../../components/ui';
import { FadeInUp, Stagger } from '../../components/motion';
import { colors, spacing } from '../../theme';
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
            <Text variant="display">Stays</Text>
            <Text variant="bodyMuted">Your complete stay journey, in one place.</Text>
          </View>
          <Button
            title="Add stay"
            size="sm"
            fullWidth={false}
            onPress={() => navigation.navigate('AddStay')}
            leftIcon={<Ionicons name="add" size={16} color={colors.white} />}
          />
        </View>
      </FadeInUp>

      {history.isLoading ? (
        <Loader />
      ) : items.length === 0 ? (
        <Card animate>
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
        <Stagger stagger={70} initialDelay={60} style={styles.timeline}>
          {items.map((item, i) => {
            const active = !item.checkout_completed_at;
            return (
              <View key={item.stay_id} style={styles.row}>
                <View style={styles.railCol}>
                  <View style={[styles.node, active && styles.nodeActive]}>
                    <Ionicons
                      name={active ? 'radio-button-on' : 'checkmark'}
                      size={active ? 14 : 12}
                      color={active ? colors.brand : colors.inkFaint}
                    />
                  </View>
                  {i < items.length - 1 ? <View style={styles.rail} /> : null}
                </View>
                <Card
                  style={styles.card}
                  onPress={active ? () => navigation.navigate('PropertyDetails') : undefined}
                >
                  <View style={styles.cardHead}>
                    <IconTile icon="business" size={42} />
                    <View style={{ flex: 1 }}>
                      <Text variant="title" numberOfLines={1}>
                        {item.property_name}
                      </Text>
                      <Text variant="caption" numberOfLines={1}>
                        {[item.city, item.state].filter(Boolean).join(', ') || item.property_type_label}
                      </Text>
                    </View>
                    <Badge label={titleCase(item.status)} tone={statusTone(item.status)} />
                  </View>
                  <View style={styles.metaRow}>
                    <Meta label="Room" value={item.room_number || '—'} />
                    <Meta label="From" value={formatDate(item.checkin_at)} />
                    <Meta
                      label="To"
                      value={item.checkout_completed_at ? formatDate(item.checkout_completed_at) : 'Present'}
                    />
                  </View>
                </Card>
              </View>
            );
          })}
        </Stagger>
      )}
    </Screen>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text variant="captionMuted">{label}</Text>
      <Text variant="label" style={{ marginTop: 2 }}>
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
  headText: { flex: 1, gap: 4 },
  timeline: { gap: 0 },
  row: { flexDirection: 'row', gap: spacing.md },
  railCol: { alignItems: 'center', width: 28 },
  node: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.lineSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  nodeActive: {
    backgroundColor: colors.brandSoft,
  },
  rail: {
    flex: 1,
    width: 2,
    backgroundColor: colors.line,
    marginVertical: 4,
  },
  card: { flex: 1, marginBottom: spacing.md },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  metaRow: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
});
