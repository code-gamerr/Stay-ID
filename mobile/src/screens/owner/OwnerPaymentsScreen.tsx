import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, Card, EmptyState, IconTile, Loader, Screen, Text } from '../../components/ui';
import { FadeInUp, PressableScale, Stagger } from '../../components/motion';
import { MeshBackground } from '../../components/motion/MeshBackground';
import {
  CollectPaymentSheet,
  formatPaymentReference,
  type CollectPaymentPayload,
} from '../../components/owner/CollectPaymentSheet';
import {
  MarkReceivedSheet,
  type MarkReceivedPayload,
} from '../../components/owner/MarkReceivedSheet';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatCurrency, formatDate, titleCase } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import {
  createOwnerPayment,
  fetchOwnerPayments,
  fetchOwnerProperties,
  fetchOwnerStays,
  markPaymentPaid,
  type OwnerPaymentRow,
} from '../../api/owner';

type Filter = 'all' | 'unpaid' | 'partial' | 'paid';

function isPaid(p: OwnerPaymentRow) {
  return p.status?.toUpperCase() === 'PAID' || p.pending_amount <= 0;
}

function isPartial(p: OwnerPaymentRow) {
  return !isPaid(p) && (p.paid_amount ?? 0) > 0;
}

export function OwnerPaymentsScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>('all');
  const [propertyId, setPropertyId] = useState<string>('');
  const [collectOpen, setCollectOpen] = useState(false);
  const [markPayment, setMarkPayment] = useState<OwnerPaymentRow | null>(null);

  const payments = useQuery({
    queryKey: ['owner-payments', propertyId],
    queryFn: () =>
      fetchOwnerPayments({
        propertyId: propertyId || undefined,
      }),
  });
  const stays = useQuery({
    queryKey: ['owner-stays-active'],
    queryFn: () => fetchOwnerStays({ status: 'ACTIVE' }),
  });
  const properties = useQuery({
    queryKey: ['owner-properties'],
    queryFn: fetchOwnerProperties,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['owner-payments'] });
    void queryClient.invalidateQueries({ queryKey: ['owner-dashboard'] });
  };

  const collect = useMutation({
    mutationFn: async (payload: CollectPaymentPayload) => {
      const created = await createOwnerPayment({
        stayId: payload.stayId,
        amount: payload.amount,
        paymentType: payload.paymentType,
        status: 'PENDING',
      });
      if (payload.collectNow) {
        await markPaymentPaid(created.payment_id, {
          amountReceived: payload.amount,
          reference: formatPaymentReference(payload.method ?? 'CASH', payload.transactionReference),
        });
      }
      return { created, collected: payload.collectNow };
    },
    onSuccess: (res) => {
      setCollectOpen(false);
      invalidate();
      appDialog.toast(
        res.collected ? 'Payment collected' : 'Invoice added — pending collection',
        'success',
      );
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not save payment',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const markReceived = useMutation({
    mutationFn: ({
      payment,
      details,
    }: {
      payment: OwnerPaymentRow;
      details: MarkReceivedPayload;
    }) =>
      markPaymentPaid(payment.payment_id, {
        amountReceived: details.amountReceived,
        paidAt: details.paidAt,
        reference: details.reference,
      }),
    onSuccess: () => {
      setMarkPayment(null);
      invalidate();
      appDialog.toast('Collection recorded', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not update',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const items = payments.data ?? [];

  const stats = useMemo(() => {
    const pending = items.reduce((sum, p) => sum + (p.pending_amount || 0), 0);
    const collected = items.reduce((sum, p) => sum + (p.paid_amount || 0), 0);
    const unpaidCount = items.filter((p) => !isPaid(p)).length;
    const paidCount = items.filter(isPaid).length;
    return { pending, collected, unpaidCount, paidCount, total: items.length };
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === 'paid') return items.filter(isPaid);
    if (filter === 'unpaid') return items.filter((p) => !isPaid(p) && !isPartial(p));
    if (filter === 'partial') return items.filter(isPartial);
    return items;
  }, [items, filter]);

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'unpaid', label: 'Unpaid' },
    { key: 'partial', label: 'Partial' },
    { key: 'paid', label: 'Paid' },
  ];

  return (
    <Screen
      scroll
      padded={false}
      refreshing={payments.isRefetching}
      onRefresh={() => payments.refetch()}
      contentStyle={{
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        paddingBottom: 100 + Math.max(insets.bottom, 16),
        gap: spacing.xl,
      }}
    >
      <MeshBackground variant="soft" />

      <FadeInUp>
        <View style={styles.headRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="display" color={colors.ink}>
              Payments
            </Text>
            <Text variant="bodyMuted" color={colors.inkMuted}>
              Collect rent, deposits, and track your ledger.
            </Text>
          </View>
          <PressableScale
            onPress={() => setCollectOpen(true)}
            style={[styles.fab, { backgroundColor: colors.brand }]}
          >
            <Ionicons name="add" size={26} color="#FFFFFF" />
          </PressableScale>
        </View>
      </FadeInUp>

      <View style={styles.statRow}>
        <Card style={[styles.statCard, { borderColor: colors.line }]} bordered>
          <IconTile icon="wallet-outline" size={40} color={colors.warn} background={colors.warnSoft} />
          <Text variant="overline" color={colors.inkFaint} style={{ marginTop: spacing.sm }}>
            To collect
          </Text>
          <Text variant="title" color={colors.ink} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(stats.pending)}
          </Text>
          <Text variant="caption" color={colors.inkMuted}>
            {stats.unpaidCount} open
          </Text>
        </Card>
        <Card style={[styles.statCard, { borderColor: colors.line }]} bordered>
          <IconTile
            icon="checkmark-circle-outline"
            size={40}
            color={colors.success}
            background={colors.successSoft}
          />
          <Text variant="overline" color={colors.inkFaint} style={{ marginTop: spacing.sm }}>
            Collected
          </Text>
          <Text variant="title" color={colors.ink} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(stats.collected)}
          </Text>
          <Text variant="caption" color={colors.inkMuted}>
            {stats.paidCount} settled
          </Text>
        </Card>
      </View>

      <Button
        title="Collect payment"
        onPress={() => setCollectOpen(true)}
        leftIcon={<Ionicons name="cash-outline" size={18} color="#FFFFFF" />}
      />

      {(properties.data?.length ?? 0) > 1 ? (
        <ScrollChips
          label="Property"
          options={[
            { id: '', label: 'All' },
            ...(properties.data ?? []).map((p) => ({
              id: p.propertyId,
              label: p.propertyName,
            })),
          ]}
          value={propertyId}
          onChange={setPropertyId}
        />
      ) : null}

      <View style={[styles.tabs, { backgroundColor: colors.lineSoft }]}>
        {filters.map((t) => (
          <PressableScale
            key={t.key}
            style={[styles.tab, filter === t.key && { backgroundColor: colors.brand }]}
            onPress={() => setFilter(t.key)}
          >
            <Text variant="caption" weight="semibold" color={filter === t.key ? '#FFFFFF' : colors.inkMuted}>
              {t.label}
            </Text>
          </PressableScale>
        ))}
      </View>

      {payments.isLoading ? (
        <Loader label="Loading payments…" />
      ) : filtered.length === 0 ? (
        <Card bordered>
          <EmptyState
            icon="receipt-outline"
            title={stats.total === 0 ? 'No payments yet' : 'Nothing in this filter'}
            description={
              stats.total === 0
                ? 'Tap Collect payment to record rent or a deposit from an active tenant.'
                : 'Try another status or property.'
            }
          />
          {stats.total === 0 ? (
            <Button
              title="Collect first payment"
              onPress={() => setCollectOpen(true)}
              style={{ marginTop: spacing.lg }}
            />
          ) : null}
        </Card>
      ) : (
        <Stagger stagger={45} initialDelay={30} style={styles.list}>
          {filtered.map((p) => {
            const paid = isPaid(p);
            const partial = isPartial(p);
            return (
              <Card key={p.payment_id} bordered>
                <View style={styles.itemHead}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="label" color={colors.ink} numberOfLines={1}>
                      {p.tenant}
                    </Text>
                    <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                      {p.property_name} · {p.room} · {titleCase(p.payment_type)}
                    </Text>
                    <Text variant="captionMuted" color={colors.inkFaint} style={{ marginTop: 2 }}>
                      {p.paid_at
                        ? `Paid ${formatDate(p.paid_at)}`
                        : p.due_at
                          ? `Due ${formatDate(p.due_at)}`
                          : 'No due date'}
                      {p.reference ? ` · ${p.reference}` : ''}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text variant="title" color={colors.ink}>
                      {formatCurrency(p.amount)}
                    </Text>
                    <Badge
                      label={paid ? 'Paid' : partial ? 'Partial' : titleCase(p.status)}
                      tone={paid ? 'success' : partial ? 'warn' : 'danger'}
                      style={{ marginTop: 4 }}
                    />
                  </View>
                </View>

                {!paid ? (
                  <View style={[styles.pendingBar, { backgroundColor: colors.warnSoft }]}>
                    <Text variant="caption" color={colors.warn}>
                      Pending {formatCurrency(p.pending_amount)}
                      {partial ? ` · received ${formatCurrency(p.paid_amount)}` : ''}
                    </Text>
                  </View>
                ) : null}

                {!paid ? (
                  <Button
                    title="Record collection"
                    size="sm"
                    onPress={() => setMarkPayment(p)}
                    style={{ marginTop: spacing.md }}
                    leftIcon={<Ionicons name="wallet-outline" size={16} color="#FFFFFF" />}
                  />
                ) : null}
              </Card>
            );
          })}
        </Stagger>
      )}

      <CollectPaymentSheet
        visible={collectOpen}
        onClose={() => setCollectOpen(false)}
        stays={stays.data ?? []}
        submitting={collect.isPending}
        onSubmit={(payload) => collect.mutate(payload)}
      />

      <MarkReceivedSheet
        visible={!!markPayment}
        payment={markPayment}
        submitting={markReceived.isPending}
        onClose={() => setMarkPayment(null)}
        onConfirm={(details) => {
          if (!markPayment) return;
          markReceived.mutate({ payment: markPayment, details });
        }}
      />
    </Screen>
  );
}

function ScrollChips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  const colors = useThemeColors();
  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="overline" color={colors.inkFaint}>
        {label}
      </Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const on = value === o.id;
          return (
            <PressableScale
              key={o.id || 'all'}
              onPress={() => onChange(o.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: on ? colors.brandSoft : colors.surfaceRaised,
                  borderColor: on ? colors.brand : colors.line,
                },
              ]}
            >
              <Text variant="caption" weight="semibold" color={on ? colors.brand : colors.inkMuted} numberOfLines={1}>
                {o.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  fab: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: 0,
  },
  tabs: {
    flexDirection: 'row',
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  list: { gap: spacing.md },
  itemHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  pendingBar: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    maxWidth: '100%',
  },
});
