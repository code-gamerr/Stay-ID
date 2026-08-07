import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Loader,
  Screen,
  ScreenHeader,
  Text,
} from '../../components/ui';
import { PressableScale, Stagger } from '../../components/motion';
import { colors, radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatCurrency, formatDate, titleCase } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { useRazorpayCheckout } from '../../lib/razorpay-checkout';
import { appDialog } from '../../store/overlay';
import {
  confirmMockTenantPayment,
  createTenantPaymentCheckout,
  fetchTenantPaymentReceipt,
  fetchTenantPayments,
  type TenantPaymentCheckout,
  verifyTenantPayment,
} from '../../api/queries';

type Filter = 'all' | 'pending' | 'paid';
type SheetMode = 'pay' | 'success' | 'receipt';

function isPaid(p: { status: string; pending_amount: number }) {
  return p.status.toUpperCase() === 'PAID' || p.pending_amount <= 0;
}

export function PaymentsScreen() {
  const route = useRoute();
  const themeColors = useThemeColors();
  const isTab = route.name === 'Pay';
  const queryClient = useQueryClient();
  const { openCheckout, RazorpayUI } = useRazorpayCheckout();
  const payments = useQuery({ queryKey: ['tenant-payments'], queryFn: fetchTenantPayments });
  const [filter, setFilter] = useState<Filter>('all');
  const [sheetMode, setSheetMode] = useState<SheetMode | null>(null);
  const [payTarget, setPayTarget] = useState<{ id: string; amount: number } | null>(null);
  const [checkout, setCheckout] = useState<TenantPaymentCheckout | null>(null);
  const [sheetError, setSheetError] = useState<string>();
  const [receiptId, setReceiptId] = useState<string>();
  const [successPaymentId, setSuccessPaymentId] = useState<string>();
  const [verifying, setVerifying] = useState(false);

  const receipt = useQuery({
    queryKey: ['tenant-receipt', receiptId],
    queryFn: () => fetchTenantPaymentReceipt(receiptId!),
    enabled: Boolean(receiptId) && sheetMode === 'receipt',
  });

  const onPaid = (paymentId: string) => {
    void queryClient.invalidateQueries({ queryKey: ['tenant-payments'] });
    void queryClient.invalidateQueries({ queryKey: ['tenant-me'] });
    setCheckout(null);
    setPayTarget(null);
    setSuccessPaymentId(paymentId);
    setSheetMode('success');
    setSheetError(undefined);
    setVerifying(false);
    appDialog.toast('Payment recorded', 'success');
  };

  const launchRazorpay = (session: TenantPaymentCheckout) => {
    if (!session.razorpay_key_id) {
      setSheetError('Razorpay key is missing. Check server configuration.');
      return;
    }

    // Hide our pay sheet so its keyboard handling doesn't fight Razorpay's WebView.
    setSheetMode(null);
    setSheetError(undefined);

    openCheckout(
      {
        key: session.razorpay_key_id,
        amount: session.amount_paise,
        currency: session.currency || 'INR',
        order_id: session.order_id,
        name: 'nexStayIn',
        description: session.description || 'Stay payment',
        prefill: {
          name: session.prefill.name,
          email: session.prefill.email,
          contact: session.prefill.contact,
        },
        theme: { color: '#0D9488' },
        notes: { payment_id: session.payment_id },
      },
      {
        onSuccess: (data) => {
          setVerifying(true);
          setSheetMode('pay');
          setSheetError(undefined);
          void verifyTenantPayment(session.payment_id, {
            razorpayOrderId: data.razorpay_order_id,
            razorpayPaymentId: data.razorpay_payment_id,
            razorpaySignature: data.razorpay_signature,
          })
            .then(() => onPaid(session.payment_id))
            .catch((err) => {
              setVerifying(false);
              setSheetError(
                getApiErrorMessage(
                  err,
                  'Payment succeeded but verification failed. Save your Razorpay payment ID and contact support.',
                ),
              );
            });
        },
        onFailure: (error) => {
          setSheetMode('pay');
          setSheetError(error.description || 'Payment failed. Please try again.');
        },
        onClose: () => {
          setSheetMode('pay');
        },
      },
    );
  };

  const startCheckout = useMutation({
    mutationFn: (paymentId: string) => createTenantPaymentCheckout(paymentId),
    onSuccess: (data) => {
      setCheckout(data);
      setSheetError(undefined);
      if (data.payment_mode === 'razorpay') {
        launchRazorpay(data);
      }
    },
    onError: (err) => {
      setPayTarget(null);
      setSheetMode(null);
      setCheckout(null);
      void appDialog.alert({
        title: 'Payment failed',
        message: getApiErrorMessage(err, 'Could not start payment.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      });
    },
  });

  const confirmMock = useMutation({
    mutationFn: (paymentId: string) => confirmMockTenantPayment(paymentId),
    onSuccess: (_data, paymentId) => onPaid(paymentId),
    onError: (err) => setSheetError(getApiErrorMessage(err, 'Could not confirm payment.')),
  });

  const items = payments.data?.payment_history ?? [];
  const pending = payments.data?.current_balance.total_pending ?? 0;
  const totals = payments.data?.totals;

  const filtered = useMemo(() => {
    if (filter === 'paid') return items.filter(isPaid);
    if (filter === 'pending') return items.filter((p) => !isPaid(p));
    return items;
  }, [items, filter]);

  const firstPending = items.find((p) => !isPaid(p));

  const openPay = (id: string, amount: number) => {
    setPayTarget({ id, amount });
    setCheckout(null);
    setSheetError(undefined);
    setSheetMode('pay');
    startCheckout.mutate(id);
  };

  const openReceipt = (id: string) => {
    setReceiptId(id);
    setSheetError(undefined);
    setSheetMode('receipt');
  };

  const closeSheet = () => {
    setSheetMode(null);
    setPayTarget(null);
    setCheckout(null);
    setReceiptId(undefined);
    setSuccessPaymentId(undefined);
    setSheetError(undefined);
    setVerifying(false);
  };

  const sheetVisible = sheetMode !== null;
  const isMockCheckout = checkout?.payment_mode === 'mock';
  const isRazorpayCheckout = checkout?.payment_mode === 'razorpay';

  return (
    <Screen scroll padded={false} refreshing={payments.isRefetching} onRefresh={() => payments.refetch()}>
      {RazorpayUI}
      <View style={styles.padded}>
        {isTab ? (
          <View style={styles.tabHead}>
            <Text variant="display">Pay</Text>
            <Text variant="bodyMuted">Rent, deposits and stay charges.</Text>
          </View>
        ) : (
          <ScreenHeader title="Payments" />
        )}
      </View>

      {payments.isLoading ? (
        <Loader label="Loading payments…" />
      ) : payments.isError ? (
        <View style={styles.padded}>
          <Card>
            <EmptyState
              icon="cloud-offline-outline"
              title="Could not load payments"
              description={getApiErrorMessage(payments.error, 'Check your connection and try again.')}
            />
            <Button title="Retry" onPress={() => payments.refetch()} style={{ marginTop: spacing.md }} />
          </Card>
        </View>
      ) : (
        <View style={styles.padded}>
          {sheetError && !sheetVisible ? (
            <Card style={styles.errorBanner}>
              <Text variant="caption" color={colors.danger}>
                {sheetError}
              </Text>
            </Card>
          ) : null}

          <Card animate>
            <Text variant="overline">{pending > 0 ? 'Total Due' : 'All settled'}</Text>
            <View style={styles.dueRow}>
              <Text variant="display">{formatCurrency(pending)}</Text>
              {pending > 0 && firstPending ? (
                <Button
                  title="Pay Now"
                  fullWidth={false}
                  size="sm"
                  onPress={() => openPay(firstPending.payment_id, firstPending.pending_amount)}
                />
              ) : null}
            </View>
            {totals ? (
              <View style={styles.totalsRow}>
                <Text variant="caption">
                  Paid so far{' '}
                  <Text variant="caption" weight="bold" color={colors.success}>
                    {formatCurrency(totals.total_paid)}
                  </Text>
                </Text>
                <Text variant="caption">{totals.payment_count} payments</Text>
              </View>
            ) : null}
          </Card>

          <View style={styles.tabs}>
            {(['all', 'pending', 'paid'] as Filter[]).map((t) => (
              <PressableScale
                key={t}
                style={[styles.tab, filter === t && styles.tabActive]}
                onPress={() => setFilter(t)}
              >
                <Text variant="label" color={filter === t ? colors.white : colors.inkMuted}>
                  {titleCase(t)}
                </Text>
              </PressableScale>
            ))}
          </View>

          {filtered.length === 0 ? (
            <Card animate>
              <EmptyState
                icon="receipt-outline"
                title="No payments here"
                description={
                  filter === 'pending'
                    ? 'You have nothing due right now.'
                    : filter === 'paid'
                      ? 'No completed payments yet.'
                      : 'Payments for your stay will show up here.'
                }
              />
            </Card>
          ) : (
            <Stagger stagger={55} initialDelay={40} style={styles.list}>
              {filtered.map((p) => {
                const paid = isPaid(p);
                return (
                  <Card key={p.payment_id} style={styles.payCard}>
                    <View style={styles.payHead}>
                      <View style={{ flex: 1 }}>
                        <Text variant="label">{titleCase(p.reason)}</Text>
                        <Text variant="caption">
                          {p.property_name ? `${p.property_name} · ` : ''}
                          {formatDate(p.due_at ?? p.recorded_at)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text variant="title">{formatCurrency(p.total_amount)}</Text>
                        <Badge label={paid ? 'Paid' : titleCase(p.status)} tone={paid ? 'success' : 'warn'} />
                      </View>
                    </View>
                    {!paid ? (
                      <Button
                        title={`Pay ${formatCurrency(p.pending_amount)}`}
                        size="sm"
                        onPress={() => openPay(p.payment_id, p.pending_amount)}
                        style={{ marginTop: spacing.md }}
                      />
                    ) : (
                      <Button
                        title="View receipt"
                        variant="secondary"
                        size="sm"
                        onPress={() => openReceipt(p.payment_id)}
                        style={{ marginTop: spacing.md }}
                      />
                    )}
                  </Card>
                );
              })}
            </Stagger>
          )}
        </View>
      )}

      <BottomSheet
        visible={sheetVisible}
        onClose={closeSheet}
        title={
          sheetMode === 'success'
            ? undefined
            : sheetMode === 'receipt'
              ? 'Payment receipt'
              : payTarget
                ? `Pay ${formatCurrency(payTarget.amount)}`
                : 'Pay'
        }
        headerRight={
          sheetMode === 'pay' && checkout ? (
            <Badge
              label={isMockCheckout ? 'Mock' : 'Razorpay'}
              tone={isMockCheckout ? 'warn' : 'brand'}
            />
          ) : undefined
        }
      >
        {sheetMode === 'success' ? (
          <View style={styles.successBox}>
            <View style={[styles.successIconWrap, { backgroundColor: themeColors.successSoft }]}>
              <Ionicons name="checkmark-circle" size={40} color={themeColors.success} />
            </View>
            <Text variant="h2" center>
              Payment successful
            </Text>
            <Text variant="bodyMuted" center style={{ marginTop: spacing.sm }}>
              Your payment has been recorded. You can open the receipt anytime from history.
            </Text>
            <Button
              title="View receipt"
              onPress={() => {
                if (successPaymentId) openReceipt(successPaymentId);
              }}
              style={{ marginTop: spacing.xl }}
            />
            <Button title="Done" variant="ghost" onPress={closeSheet} style={{ marginTop: spacing.sm }} />
          </View>
        ) : null}

        {sheetMode === 'receipt' ? (
          receipt.isLoading ? (
            <View style={styles.qrLoading}>
              <ActivityIndicator color={themeColors.brand} />
              <Text variant="caption" style={{ marginTop: spacing.md }}>
                Loading receipt…
              </Text>
            </View>
          ) : receipt.isError || !receipt.data ? (
            <View style={styles.mockBox}>
              <Text variant="bodyMuted" center>
                {getApiErrorMessage(receipt.error, 'Could not load this receipt.')}
              </Text>
              <Button
                title="Retry"
                variant="secondary"
                onPress={() => receipt.refetch()}
                style={{ marginTop: spacing.lg }}
              />
            </View>
          ) : (
            <View style={styles.receiptBox}>
              <Badge label="Paid" tone="success" />
              <Text variant="overline" style={{ marginTop: spacing.md }}>
                Receipt number
              </Text>
              <Text variant="title">{receipt.data.receipt_number}</Text>
              <Text variant="display" style={{ marginTop: spacing.lg }}>
                {formatCurrency(receipt.data.paid_amount)}
              </Text>
              <Text variant="caption">
                of {formatCurrency(receipt.data.total_amount)} · {titleCase(receipt.data.payment_type)}
              </Text>
              <View style={[styles.receiptMeta, { borderTopColor: themeColors.lineSoft }]}>
                <MetaRow label="Tenant" value={receipt.data.tenant_name} />
                <MetaRow label="Property" value={receipt.data.property_name || '—'} />
                <MetaRow label="Room" value={receipt.data.room_number || '—'} />
                <MetaRow
                  label="Paid on"
                  value={formatDate(receipt.data.paid_at ?? receipt.data.issued_at)}
                />
              </View>
              <Button title="Close" variant="secondary" onPress={closeSheet} style={{ marginTop: spacing.lg }} />
            </View>
          )
        ) : null}

        {sheetMode === 'pay' ? (
          <>
            {sheetError ? (
              <Text variant="caption" color={themeColors.danger} style={{ marginBottom: spacing.md }}>
                {sheetError}
              </Text>
            ) : null}

            {startCheckout.isPending || verifying || (!checkout && !sheetError) ? (
              <View style={styles.qrLoading}>
                <ActivityIndicator color={themeColors.brand} />
                <Text variant="caption" style={{ marginTop: spacing.md }}>
                  {verifying ? 'Confirming payment…' : 'Opening Razorpay…'}
                </Text>
              </View>
            ) : isMockCheckout ? (
              <View style={styles.mockBox}>
                <View style={[styles.successIconWrap, { backgroundColor: themeColors.brandSoft }]}>
                  <Ionicons name="flask-outline" size={28} color={themeColors.brand} />
                </View>
                <Text variant="bodyMuted" center style={{ marginVertical: spacing.md }}>
                  Mock payment mode is enabled on this environment. Confirm to record this payment
                  without a real transfer, or ask your admin to set SIGNUP_PAYMENT_MODE=razorpay with
                  Razorpay keys.
                </Text>
                <Button
                  title="Mark as paid"
                  loading={confirmMock.isPending}
                  onPress={() => payTarget && confirmMock.mutate(payTarget.id)}
                />
              </View>
            ) : isRazorpayCheckout ? (
              <View style={styles.mockBox}>
                <View style={[styles.successIconWrap, { backgroundColor: themeColors.brandSoft }]}>
                  <Ionicons name="card-outline" size={28} color={themeColors.brand} />
                </View>
                <Text variant="bodyMuted" center style={{ marginVertical: spacing.md }}>
                  Complete payment in the Razorpay window. If it closed, tap below to open it again.
                </Text>
                <Button
                  title={`Pay ${formatCurrency(payTarget?.amount ?? checkout.amount_inr)} with Razorpay`}
                  onPress={() => launchRazorpay(checkout)}
                />
              </View>
            ) : null}
          </>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text variant="caption" color={colors.inkMuted}>
        {label}
      </Text>
      <Text variant="label" style={{ flex: 1, textAlign: 'right' }} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacing.lg },
  tabHead: { gap: 4, paddingVertical: spacing.md },
  errorBanner: { marginBottom: spacing.md },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.lineSoft,
    borderRadius: radius.md,
    padding: 4,
    marginTop: spacing.lg,
    gap: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  tabActive: {
    backgroundColor: colors.brand,
  },
  list: { marginTop: spacing.lg, gap: spacing.md },
  payCard: {},
  payHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  qrLoading: { alignItems: 'center', paddingVertical: spacing['3xl'] },
  mockBox: { alignItems: 'center', paddingVertical: spacing.lg },
  successBox: { alignItems: 'center', paddingVertical: spacing.lg },
  successIconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  receiptBox: { paddingVertical: spacing.sm },
  receiptMeta: {
    marginTop: spacing.xl,
    gap: spacing.md,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
});
