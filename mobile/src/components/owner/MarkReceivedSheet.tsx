import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet, Button, Input, Text } from '../ui';
import { PressableScale } from '../motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatCurrency, titleCase } from '../../lib/format';
import type { OwnerPaymentRow } from '../../api/owner';
import { PAYMENT_METHODS, formatPaymentReference } from './CollectPaymentSheet';

export type MarkReceivedPayload = {
  amountReceived: number;
  paidAt: string;
  reference: string;
  paymentMode: 'full' | 'partial';
};

type Props = {
  visible: boolean;
  payment: OwnerPaymentRow | null;
  submitting?: boolean;
  onClose: () => void;
  onConfirm: (payload: MarkReceivedPayload) => void;
};

/** Record full or partial collection against an existing invoice. */
export function MarkReceivedSheet({ visible, payment, submitting, onClose, onConfirm }: Props) {
  const colors = useThemeColors();
  const [method, setMethod] = useState('UPI');
  const [txnRef, setTxnRef] = useState('');
  const [mode, setMode] = useState<'full' | 'partial'>('full');
  const [partialAmount, setPartialAmount] = useState('');
  const [error, setError] = useState<string>();

  const pending = payment?.pending_amount ?? 0;

  const amountReceived = useMemo(() => {
    if (mode === 'full') return pending;
    const n = Number(partialAmount);
    return Number.isFinite(n) ? n : 0;
  }, [mode, partialAmount, pending]);

  useEffect(() => {
    if (!visible || !payment) return;
    setMethod('UPI');
    setTxnRef('');
    setMode('full');
    setPartialAmount('');
    setError(undefined);
  }, [visible, payment?.payment_id]);

  const needsRef =
    method === 'UPI' ||
    method === 'BANK_TRANSFER' ||
    method === 'DEBIT_CARD' ||
    method === 'CREDIT_CARD';

  const submit = () => {
    if (amountReceived <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (amountReceived > pending + 0.001) {
      setError(`Cannot exceed pending ${formatCurrency(pending)}.`);
      return;
    }
    if (needsRef && !txnRef.trim()) {
      setError('Add a transaction reference for this method.');
      return;
    }
    setError(undefined);
    onConfirm({
      amountReceived,
      paidAt: new Date().toISOString(),
      reference: formatPaymentReference(method, txnRef),
      paymentMode: amountReceived >= pending - 0.001 ? 'full' : 'partial',
    });
  };

  return (
    <BottomSheet
      visible={visible && !!payment}
      onClose={onClose}
      title="Record collection"
      subtitle={
        payment
          ? `${payment.tenant} · ${titleCase(payment.payment_type)} · pending ${formatCurrency(pending)}`
          : undefined
      }
      style={{ maxHeight: '92%' }}
    >
      {payment ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          <View style={[styles.summary, { backgroundColor: colors.surfaceRaised }]}>
            <View style={{ flex: 1 }}>
              <Text variant="overline" color={colors.inkFaint}>
                Invoice total
              </Text>
              <Text variant="title" color={colors.ink}>
                {formatCurrency(payment.amount)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant="overline" color={colors.inkFaint}>
                Already paid
              </Text>
              <Text variant="title" color={colors.success}>
                {formatCurrency(payment.paid_amount)}
              </Text>
            </View>
          </View>

          <View style={styles.modeRow}>
            {(['full', 'partial'] as const).map((m) => {
              const on = mode === m;
              return (
                <PressableScale
                  key={m}
                  onPress={() => setMode(m)}
                  style={[
                    styles.modeBtn,
                    {
                      backgroundColor: on ? colors.brandSoft : colors.surfaceRaised,
                      borderColor: on ? colors.brand : colors.line,
                    },
                  ]}
                >
                  <Text variant="label" color={on ? colors.brand : colors.inkMuted}>
                    {m === 'full' ? `Full · ${formatCurrency(pending)}` : 'Partial amount'}
                  </Text>
                </PressableScale>
              );
            })}
          </View>

          {mode === 'partial' ? (
            <Input
              label="Amount received (₹)"
              placeholder={String(pending)}
              keyboardType="number-pad"
              value={partialAmount}
              onChangeText={(t) => setPartialAmount(t.replace(/[^\d.]/g, ''))}
            />
          ) : null}

          <Text variant="label" color={colors.ink}>
            Paid via
          </Text>
          <View style={styles.chips}>
            {PAYMENT_METHODS.map((m) => {
              const on = method === m.value;
              return (
                <PressableScale
                  key={m.value}
                  onPress={() => setMethod(m.value)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: on ? colors.brand : colors.surfaceRaised,
                      borderColor: on ? colors.brand : colors.line,
                    },
                  ]}
                >
                  <Text variant="caption" weight="semibold" color={on ? '#FFFFFF' : colors.inkMuted}>
                    {m.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>

          <Input
            label={needsRef ? 'Transaction reference *' : 'Reference (optional)'}
            placeholder="UPI Ref / cheque no. / note"
            value={txnRef}
            onChangeText={setTxnRef}
            autoCapitalize="characters"
          />

          {error ? (
            <Text variant="caption" color={colors.danger}>
              {error}
            </Text>
          ) : null}

          <Button
            title={`Record ${formatCurrency(amountReceived || 0)}`}
            onPress={submit}
            loading={submitting}
            disabled={submitting || amountReceived <= 0}
            leftIcon={<Ionicons name="checkmark-circle-outline" size={18} color="#FFF" />}
          />
        </ScrollView>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: spacing.md, paddingBottom: spacing.lg },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xl,
  },
  modeRow: { flexDirection: 'row', gap: spacing.sm },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
});
