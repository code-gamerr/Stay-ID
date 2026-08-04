import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Badge, Button, Card, EmptyState, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { PressableScale, Stagger } from '../../components/motion';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatDate, titleCase } from '../../lib/format';
import { useOwnerStackNavigation } from '../../navigation/types';
import { fetchOwnerStays } from '../../api/owner';

export function OwnerPendingCheckinsScreen() {
  const colors = useThemeColors();
  const stack = useOwnerStackNavigation();
  const stays = useQuery({
    queryKey: ['owner-stays', 'RESERVED'],
    queryFn: () => fetchOwnerStays({ status: 'RESERVED' }),
  });

  const rows = useMemo(() => stays.data ?? [], [stays.data]);

  return (
    <Screen scroll refreshing={stays.isRefetching} onRefresh={() => stays.refetch()}>
      <ScreenHeader
        title="Pending check-ins"
        subtitle="Reserved stays waiting for room activation / payment."
      />

      {stays.isLoading ? (
        <Loader label="Loading…" />
      ) : rows.length === 0 ? (
        <Card bordered>
          <EmptyState
            icon="time-outline"
            title="No pending check-ins"
            description="New reservations will show up here until you activate them."
          />
          <Button title="Start check-in" onPress={() => stack.navigate('OwnerCheckin')} style={{ marginTop: spacing.lg }} />
        </Card>
      ) : (
        <Stagger stagger={45} style={{ gap: spacing.md }}>
          {rows.map((s) => (
            <Card key={s.stay_id} bordered>
              <Text variant="label" color={colors.ink}>
                {s.full_name}
              </Text>
              <Text variant="caption" color={colors.inkMuted}>
                {s.property_name} · Room {s.room_number}
              </Text>
              <View style={styles.meta}>
                <Badge label={titleCase(s.status)} tone="warn" />
                <Text variant="captionMuted" color={colors.inkFaint}>
                  Reserved {formatDate(s.checkin_at)}
                </Text>
              </View>
              <Button
                title="Open check-in"
                size="sm"
                style={{ marginTop: spacing.md }}
                onPress={() => stack.navigate('OwnerCheckin')}
              />
            </Card>
          ))}
        </Stagger>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm, flexWrap: 'wrap' },
});
