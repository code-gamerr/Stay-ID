import { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet, Button, Input, Text } from '../ui';
import { PressableScale } from '../motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatCurrency } from '../../lib/format';
import type { OwnerStayRow } from '../../api/owner';

export const PAYMENT_TYPES = [
  { value: 'RENT', label: 'Rent', icon: 'home-outline' as const },
  { value: 'DEPOSIT', label: 'Deposit', icon: 'shield-outline' as const },
  { value: 'UTILITY', label: 'Utility', icon: 'flash-outline' as const },
  { value: 'PENALTY', label: 'Penalty', icon: 'alert-circle-outline' as const },
  { value: 'OTHER', label: 'Other', icon: 'ellipsis-horizontal' as const },
];

export const PAYMENT_METHODS = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'DEBIT_CARD', label: 'Debit card' },
  { value: 'CREDIT_CARD', label: 'Credit card' },
  { value: 'DD', label: 'DD' },
  { value: 'OTHER', label: 'Other' },
] as const;

export function formatPaymentReference(method: string, transactionReference?: string): string {
  const label = PAYMENT_METHODS.find((m) => m.value === method)?.label ?? method;
  const ref = transactionReference?.trim();
  return ref ? `${label} · ${ref}` : label;
}

export type CollectPaymentPayload = {
  stayId: string;
  amount: number;
  paymentType: string;
  /** If true, create invoice then mark received immediately */
  collectNow: boolean;
  method?: string;
  transactionReference?: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  stays: OwnerStayRow[];
  submitting?: boolean;
  onSubmit: (payload: CollectPaymentPayload) => void;
};

/**
 * Custom collect payment sheet — create an invoice and optionally record cash/UPI now.
 */
export function CollectPaymentSheet({ visible, onClose, stays, submitting, onSubmit }: Props) {
  const colors = useThemeColors();
  const [stayId, setStayId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentType, setPaymentType] = useState('RENT');
  const [collectNow, setCollectNow] = useState(true);
  const [method, setMethod] = useState('UPI');
  const [txnRef, setTxnRef] = useState('');
  const [error, setError] = useState<string>();
  const [pickerOpen, setPickerOpen] = useState(false);

  const selected = useMemo(() => stays.find((s) => s.stay_id === stayId), [stays, stayId]);

  useEffect(() => {
    if (!visible) return;
    setStayId('');
    setAmount('');
    setPaymentType('RENT');
    setCollectNow(true);
    setMethod('UPI');
    setTxnRef('');
    setError(undefined);
    setPickerOpen(false);
  }, [visible]);

  useEffect(() => {
    if (!selected?.monthly_rent || amount) return;
    if (paymentType === 'RENT') setAmount(String(selected.monthly_rent));
  }, [selected?.stay_id, paymentType]);

  const needsRef =
    collectNow &&
    (method === 'UPI' ||
      method === 'BANK_TRANSFER' ||
      method === 'DEBIT_CARD' ||
      method === 'CREDIT_CARD');

  const submit = () => {
    const n = Number(amount);
    if (!stayId) {
      setError('Select a tenant stay.');
      return;
    }
    if (!Number.isFinite(n) || n <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (needsRef && !txnRef.trim()) {
      setError('Add a UPI / bank transaction reference.');
      return;
    }
    setError(undefined);
    onSubmit({
      stayId,
      amount: n,
      paymentType,
      collectNow,
      method: collectNow ? method : undefined,
      transactionReference: collectNow ? txnRef.trim() || undefined : undefined,
    });
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Collect payment"
      subtitle="Create an invoice or record money received from a tenant."
      style={{ maxHeight: '94%' }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <Text variant="label" color={colors.ink}>
          Tenant stay
        </Text>
        <PressableScale
          onPress={() => setPickerOpen((v) => !v)}
          style={[
            styles.selector,
            { backgroundColor: colors.surfaceRaised, borderColor: colors.line },
          ]}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            {selected ? (
              <>
                <Text variant="label" color={colors.ink} numberOfLines={1}>
                  {selected.full_name}
                </Text>
                <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                  {selected.property_name} · Room {selected.room_number}
                </Text>
              </>
            ) : (
              <Text variant="body" color={colors.inkFaint}>
                Select active stay
              </Text>
            )}
          </View>
          <Ionicons
            name={pickerOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={colors.inkMuted}
          />
        </PressableScale>

        {pickerOpen ? (
          <View style={[styles.pickerList, { borderColor: colors.line, backgroundColor: colors.card }]}>
            {stays.length === 0 ? (
              <Text variant="caption" color={colors.inkMuted} style={{ padding: spacing.md }}>
                No active stays. Check a tenant in first.
              </Text>
            ) : (
              stays.map((s) => {
                const active = s.stay_id === stayId;
                return (
                  <PressableScale
                    key={s.stay_id}
                    onPress={() => {
                      setStayId(s.stay_id);
                      setPickerOpen(false);
                      if (paymentType === 'RENT' && s.monthly_rent) {
                        setAmount(String(s.monthly_rent));
                      }
                    }}
                  >
                    <View
                      style={[
                        styles.pickerRow,
                        active && { backgroundColor: colors.brandSoft },
                        { borderBottomColor: colors.lineSoft },
                      ]}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text variant="label" color={colors.ink} numberOfLines={1}>
                          {s.full_name}
                        </Text>
                        <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                          {s.property_name} · Room {s.room_number}
                          {s.monthly_rent ? ` · ${formatCurrency(s.monthly_rent)}/mo` : ''}
                        </Text>
                      </View>
                      {active ? (
                        <Ionicons name="checkmark-circle" size={20} color={colors.brand} />
                      ) : null}
                    </View>
                  </PressableScale>
                );
              })
            )}
          </View>
        ) : null}

        <Text variant="label" color={colors.ink} style={{ marginTop: spacing.sm }}>
          Payment type
        </Text>
        <View style={styles.chips}>
          {PAYMENT_TYPES.map((t) => {
            const on = paymentType === t.value;
            return (
              <PressableScale
                key={t.value}
                onPress={() => {
                  setPaymentType(t.value);
                  if (t.value === 'RENT' && selected?.monthly_rent) {
                    setAmount(String(selected.monthly_rent));
                  }
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: on ? colors.brandSoft : colors.surfaceRaised,
                    borderColor: on ? colors.brand : colors.line,
                  },
                ]}
              >
                <Ionicons name={t.icon} size={14} color={on ? colors.brand : colors.inkMuted} />
                <Text variant="caption" weight="semibold" color={on ? colors.brand : colors.inkMuted}>
                  {t.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>

        <Input
          label="Amount (₹)"
          placeholder="e.g. 8500"
          keyboardType="number-pad"
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/[^\d.]/g, ''))}
          leftIcon={<Ionicons name="cash-outline" size={18} color={colors.inkFaint} />}
        />

        <View
          style={[
            styles.toggleRow,
            { backgroundColor: colors.brandSoft, borderColor: colors.brandSoft },
          ]}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="label" color={colors.ink}>
              Mark as received now
            </Text>
            <Text variant="caption" color={colors.inkMuted}>
              Record cash / UPI collected at the desk
            </Text>
          </View>
          <Switch
            value={collectNow}
            onValueChange={setCollectNow}
            trackColor={{ false: colors.line, true: colors.brand }}
            thumbColor="#FFFFFF"
          />
        </View>

        {collectNow ? (
          <>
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
          </>
        ) : (
          <Text variant="caption" color={colors.inkMuted}>
            Invoice stays unpaid until you collect later from the list.
          </Text>
        )}

        {error ? (
          <Text variant="caption" color={colors.danger}>
            {error}
          </Text>
        ) : null}

        <Button
          title={
            collectNow
              ? `Collect ${amount ? formatCurrency(Number(amount) || 0) : 'payment'}`
              : 'Add unpaid invoice'
          }
          onPress={submit}
          loading={submitting}
          disabled={submitting}
          leftIcon={
            <Ionicons name={collectNow ? 'wallet-outline' : 'document-text-outline'} size={18} color="#FFF" />
          }
        />
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    minHeight: 56,
  },
  pickerList: {
    borderWidth: 1,
    borderRadius: radius.lg,
    maxHeight: 220,
    overflow: 'hidden',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
});
