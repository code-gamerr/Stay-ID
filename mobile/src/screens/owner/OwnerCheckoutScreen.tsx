import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Input, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { PressableScale } from '../../components/motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { getApiErrorMessage } from '../../lib/api';
import { formatCurrency, formatDate } from '../../lib/format';
import { useOwnerStackNavigation } from '../../navigation/types';
import { appDialog } from '../../store/overlay';
import {
  completeOwnerCheckout,
  fetchOwnerStays,
  requestOwnerCheckout,
  type OwnerStayRow,
} from '../../api/owner';

function isCheckoutCandidate(s: OwnerStayRow) {
  const status = (s.status ?? '').toUpperCase();
  return status === 'ACTIVE' || status === 'CHECKOUT_PENDING';
}

export function OwnerCheckoutScreen() {
  const colors = useThemeColors();
  const navigation = useOwnerStackNavigation();
  const qc = useQueryClient();
  const stays = useQuery({
    queryKey: ['owner-stays', 'checkout-candidates'],
    queryFn: () => fetchOwnerStays(),
  });

  const candidates = useMemo(
    () => (stays.data ?? []).filter(isCheckoutCandidate),
    [stays.data],
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rating, setRating] = useState('5');
  const [comments, setComments] = useState('');
  const [deductions, setDeductions] = useState('0');

  const selected = useMemo(
    () => candidates.find((s) => s.stay_id === selectedId) ?? null,
    [candidates, selectedId],
  );

  useEffect(() => {
    if (selectedId && !candidates.some((s) => s.stay_id === selectedId)) {
      setSelectedId(null);
    }
  }, [candidates, selectedId]);

  const request = useMutation({
    mutationFn: (stayId: string) => requestOwnerCheckout(stayId),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['owner-stays'] });
      appDialog.toast('Checkout requested', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Request failed',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const complete = useMutation({
    mutationFn: () => {
      const score = Math.min(5, Math.max(1, Number(rating) || 1));
      return completeOwnerCheckout(selected!.stay_id, {
        rating: score,
        comments: comments.trim(),
        deposit_deductions: Number(deductions) || 0,
        checkout_at: new Date().toISOString(),
      });
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['owner-dashboard'] }),
        qc.invalidateQueries({ queryKey: ['owner-stays'] }),
      ]);
      await appDialog.alert({
        title: 'Checked out',
        message: `${selected?.full_name} has been checked out.`,
        icon: 'checkmark-circle-outline',
        iconTone: 'success',
      });
      navigation.goBack();
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Checkout failed',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const ratingOk = (() => {
    const n = Number(rating);
    return Number.isFinite(n) && n >= 1 && n <= 5;
  })();

  return (
    <Screen scroll>
      <ScreenHeader
        title="Check out"
        subtitle="Select an active or pending stay, then submit owner feedback to complete checkout."
      />

      <Card style={{ marginTop: spacing.sm }} bordered>
        <Text variant="overline" color={colors.inkFaint} style={{ marginBottom: spacing.sm }}>
          Stays ready for checkout
        </Text>
        {stays.isLoading ? (
          <Loader label="Loading stays…" />
        ) : candidates.length === 0 ? (
          <Text variant="bodyMuted" color={colors.inkMuted}>
            No active or pending stays to check out.
          </Text>
        ) : (
          candidates.map((s) => {
            const active = selectedId === s.stay_id;
            return (
              <PressableScale
                key={s.stay_id}
                style={[
                  styles.option,
                  {
                    borderColor: active ? colors.brand : colors.line,
                    backgroundColor: active ? colors.brandSoft : colors.surfaceRaised,
                  },
                ]}
                onPress={() => setSelectedId(s.stay_id)}
              >
                <Text variant="label" color={colors.ink}>
                  {s.full_name}
                </Text>
                <Text variant="caption" color={colors.inkMuted}>
                  {s.property_name} · Room {s.room_number}
                </Text>
                <Text variant="captionMuted" color={colors.inkFaint}>
                  {s.status?.toUpperCase() === 'CHECKOUT_PENDING' ? 'Checkout pending' : 'Active'} ·
                  Since {formatDate(s.checkin_at)}
                </Text>
                {s.monthly_rent != null ? (
                  <Text variant="caption" color={colors.inkMuted}>
                    {formatCurrency(s.monthly_rent)} / mo
                  </Text>
                ) : null}
              </PressableScale>
            );
          })
        )}
      </Card>

      {selected ? (
        <Card bordered>
          <Text variant="title" color={colors.ink}>
            {selected.full_name}
          </Text>
          <Text variant="bodyMuted" color={colors.inkMuted} style={{ marginTop: 4 }}>
            Stage: {selected.checkout_stage ?? selected.status}
          </Text>

          {selected.status?.toUpperCase() === 'ACTIVE' &&
          selected.checkout_stage?.toUpperCase() !== 'REQUESTED' ? (
            <Button
              title="Request checkout"
              variant="secondary"
              onPress={() => request.mutate(selected.stay_id)}
              loading={request.isPending}
              style={{ marginTop: spacing.md }}
            />
          ) : null}

          <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
            <Input
              label="Rating (1–5)"
              keyboardType="number-pad"
              value={rating}
              onChangeText={(t) => {
                const digits = t.replace(/\D/g, '').slice(0, 1);
                if (!digits) {
                  setRating('');
                  return;
                }
                const n = Math.min(5, Math.max(1, Number(digits)));
                setRating(String(n));
              }}
              maxLength={1}
            />
            <Input
              label="Feedback (min 10 chars)"
              value={comments}
              onChangeText={setComments}
              multiline
            />
            <Input
              label="Deposit deductions (₹)"
              keyboardType="decimal-pad"
              value={deductions}
              onChangeText={setDeductions}
            />
            <Button
              title="Complete checkout"
              onPress={() => complete.mutate()}
              loading={complete.isPending}
              disabled={comments.trim().length < 10 || !ratingOk}
            />
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  option: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
});
