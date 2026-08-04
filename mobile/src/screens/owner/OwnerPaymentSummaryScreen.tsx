import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Card, EmptyState, IconTile, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { PressableScale, Stagger } from '../../components/motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatCurrency } from '../../lib/format';
import { useOwnerStackNavigation } from '../../navigation/types';
import { fetchOwnerPaymentSummary, fetchOwnerProperties } from '../../api/owner';

export function OwnerPaymentSummaryScreen() {
  const colors = useThemeColors();
  const stack = useOwnerStackNavigation();
  const [propertyId, setPropertyId] = useState('');
  const [balance, setBalance] = useState<'' | 'with_due' | 'paid_up'>('with_due');

  const properties = useQuery({ queryKey: ['owner-properties'], queryFn: fetchOwnerProperties });
  const report = useQuery({
    queryKey: ['owner-payment-summary', propertyId, balance],
    queryFn: () =>
      fetchOwnerPaymentSummary({
        propertyId: propertyId || undefined,
        balance: balance || undefined,
      }),
  });

  const data = report.data;

  return (
    <Screen scroll refreshing={report.isRefetching} onRefresh={() => report.refetch()}>
      <ScreenHeader
        title="Payment summary"
        subtitle="Tenant-wise balances — same report as the web dashboard."
      />

      <View style={styles.chips}>
        <Chip
          label="With dues"
          on={balance === 'with_due'}
          onPress={() => setBalance('with_due')}
        />
        <Chip label="Paid up" on={balance === 'paid_up'} onPress={() => setBalance('paid_up')} />
        <Chip label="All" on={balance === ''} onPress={() => setBalance('')} />
      </View>

      {(properties.data?.length ?? 0) > 1 ? (
        <View style={styles.chips}>
          <Chip label="All PGs" on={!propertyId} onPress={() => setPropertyId('')} />
          {(properties.data ?? []).map((p) => (
            <Chip
              key={p.propertyId}
              label={p.propertyName}
              on={propertyId === p.propertyId}
              onPress={() => setPropertyId(p.propertyId)}
            />
          ))}
        </View>
      ) : null}

      {report.isLoading ? (
        <Loader />
      ) : !data ? (
        <Card bordered>
          <EmptyState icon="stats-chart-outline" title="Could not load summary" />
        </Card>
      ) : (
        <>
          <View style={styles.stats}>
            <Card style={styles.stat} bordered>
              <IconTile icon="alert-circle-outline" size={40} color={colors.warn} background={colors.warnSoft} />
              <Text variant="overline" color={colors.inkFaint} style={{ marginTop: spacing.sm }}>
                Pending
              </Text>
              <Text variant="title" color={colors.ink}>
                {formatCurrency(data.totals.total_pending)}
              </Text>
              <Text variant="caption" color={colors.inkMuted}>
                {data.totals.with_balance_count} tenants
              </Text>
            </Card>
            <Card style={styles.stat} bordered>
              <IconTile
                icon="checkmark-circle-outline"
                size={40}
                color={colors.success}
                background={colors.successSoft}
              />
              <Text variant="overline" color={colors.inkFaint} style={{ marginTop: spacing.sm }}>
                Collected
              </Text>
              <Text variant="title" color={colors.ink}>
                {formatCurrency(data.totals.total_collected)}
              </Text>
              <Text variant="caption" color={colors.inkMuted}>
                {data.totals.tenant_count} total
              </Text>
            </Card>
          </View>

          {(data.by_property ?? []).length > 0 ? (
            <Card bordered>
              <Text variant="overline" color={colors.inkFaint} style={{ marginBottom: spacing.sm }}>
                By property
              </Text>
              {data.by_property.map((p) => (
                <View key={p.property_id} style={styles.propRow}>
                  <Text variant="label" color={colors.ink} style={{ flex: 1 }}>
                    {p.property_name}
                  </Text>
                  <Text variant="caption" color={colors.warn}>
                    {formatCurrency(p.pending_amount)}
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}

          <Stagger stagger={35} style={{ gap: spacing.md }}>
            {(data.tenants ?? []).map((t) => (
              <PressableScale
                key={t.user_id}
                onPress={() => stack.navigate('OwnerTenantDetail', { userId: t.user_id })}
              >
                <Card bordered>
                  <View style={styles.tenantHead}>
                    <View style={{ flex: 1 }}>
                      <Text variant="label" color={colors.ink}>
                        {t.full_name}
                      </Text>
                      <Text variant="caption" color={colors.inkMuted}>
                        {t.active_stay
                          ? `${t.active_stay.property_name} · Room ${t.active_stay.room_number}`
                          : t.phone}
                      </Text>
                    </View>
                    <Text variant="title" color={t.pending_amount > 0 ? colors.warn : colors.success}>
                      {formatCurrency(t.pending_amount)}
                    </Text>
                  </View>
                </Card>
              </PressableScale>
            ))}
          </Stagger>
        </>
      )}
    </Screen>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <PressableScale
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: on ? colors.brandSoft : colors.surfaceRaised,
          borderColor: on ? colors.brand : colors.line,
        },
      ]}
    >
      <Text variant="caption" weight="semibold" color={on ? colors.brand : colors.inkMuted} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    maxWidth: '100%',
  },
  stats: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1, minWidth: 0 },
  propRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  tenantHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
