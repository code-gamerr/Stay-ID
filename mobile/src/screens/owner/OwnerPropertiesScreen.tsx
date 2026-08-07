import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Badge, Card, EmptyState, IconTile, Loader, Screen, Text } from '../../components/ui';
import { FadeInUp, PressableScale, Stagger } from '../../components/motion';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { titleCase } from '../../lib/format';
import { appDialog } from '../../store/overlay';
import { fetchOwnerProperties } from '../../api/owner';

export function OwnerPropertiesScreen() {
  const colors = useThemeColors();
  const properties = useQuery({ queryKey: ['owner-properties'], queryFn: fetchOwnerProperties });
  const items = properties.data ?? [];

  return (
    <Screen scroll refreshing={properties.isRefetching} onRefresh={() => properties.refetch()}>
      <FadeInUp>
        <View style={styles.head}>
          <Text variant="display">My Properties</Text>
          <Text variant="bodyMuted">{items.length} propert{items.length === 1 ? 'y' : 'ies'}</Text>
        </View>
      </FadeInUp>

      {properties.isLoading ? (
        <Loader />
      ) : items.length === 0 ? (
        <Card animate>
          <EmptyState
            icon="business-outline"
            title="No properties yet"
            description="Add a property from the nexStayIn web dashboard to manage it here."
          />
        </Card>
      ) : (
        <Stagger stagger={60} initialDelay={40} style={styles.list}>
          {items.map((p) => {
            const rooms =
              typeof p.totalRooms === 'number' && p.totalRooms > 0
                ? p.totalRooms
                : (p.rooms?.length ?? 0);
            return (
              <PressableScale
                key={p.propertyId}
                onPress={() =>
                  void appDialog.alert({
                    title: p.propertyName,
                    message: [
                      [p.address, [p.city, p.state].filter(Boolean).join(', '), p.pincode]
                        .filter(Boolean)
                        .join('\n') || 'No address on file.',
                      '',
                      `Type: ${titleCase(p.propertyType)}`,
                      `Rooms: ${rooms}`,
                      '',
                      'Use Check in / Check out from the dashboard to manage stays at this property.',
                    ].join('\n'),
                    icon: 'business-outline',
                    iconTone: 'brand',
                  })
                }
              >
                <Card style={styles.item}>
                  <IconTile icon="business" size={48} />
                  <View style={{ flex: 1 }}>
                    <Text variant="title" numberOfLines={1}>{p.propertyName}</Text>
                    <Text variant="caption" numberOfLines={1}>
                      {[p.city, p.state].filter(Boolean).join(', ') || p.address}
                    </Text>
                    <View style={styles.metaRow}>
                      <Badge label={titleCase(p.propertyType)} tone="brand" />
                      <Text variant="captionMuted">
                        {rooms} room{rooms === 1 ? '' : 's'}
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="information-circle-outline" size={20} color={colors.inkFaint} />
                </Card>
              </PressableScale>
            );
          })}
        </Stagger>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 4 },
  list: { gap: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4 },
});
