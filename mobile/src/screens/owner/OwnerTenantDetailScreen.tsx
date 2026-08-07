import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Linking, StyleSheet, View } from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Loader,
  Screen,
  ScreenHeader,
  Text,
} from '../../components/ui';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatCurrency, formatDate, titleCase } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import { useOwnerStackNavigation, type OwnerStackParamList } from '../../navigation/types';
import {
  createTenantAppInvite,
  fetchOwnerTenantPaymentSummary,
  fetchOwnerTenantStayHistory,
  fetchOwnerTenantSummary,
} from '../../api/owner';

export function OwnerTenantDetailScreen() {
  const colors = useThemeColors();
  const stack = useOwnerStackNavigation();
  const route = useRoute<RouteProp<OwnerStackParamList, 'OwnerTenantDetail'>>();
  const { userId } = route.params;
  const qc = useQueryClient();

  const summary = useQuery({
    queryKey: ['owner-tenant-summary', userId],
    queryFn: () => fetchOwnerTenantSummary(userId),
  });
  const billing = useQuery({
    queryKey: ['owner-tenant-billing', userId],
    queryFn: () => fetchOwnerTenantPaymentSummary(userId),
  });
  const history = useQuery({
    queryKey: ['owner-tenant-history', userId],
    queryFn: () => fetchOwnerTenantStayHistory(userId),
  });

  const invite = useMutation({
    mutationFn: () => createTenantAppInvite(userId),
    onSuccess: (data) =>
      void appDialog.alert({
        title: 'Tenant app invite',
        message: `PIN: ${data.pin}\nPhone: ${data.phone}\nShare this PIN so they can sign in to the nexStayIn tenant app.\nExpires ${formatDate(data.expires_at)}.`,
        icon: 'phone-portrait-outline',
        iconTone: 'brand',
      }),
    onError: (err) =>
      void appDialog.alert({
        title: 'Invite failed',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const t = summary.data;
  const pending = billing.data?.current_balance.total_pending ?? 0;

  if (summary.isLoading) {
    return (
      <Screen>
        <ScreenHeader title="Tenant" />
        <Loader label="Loading profile…" />
      </Screen>
    );
  }

  if (!t) {
    return (
      <Screen>
        <ScreenHeader title="Tenant" />
        <Card bordered>
          <Text variant="title" center color={colors.ink}>
            Could not load tenant
          </Text>
          <Button title="Retry" onPress={() => summary.refetch()} style={{ marginTop: spacing.lg }} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      refreshing={summary.isRefetching}
      onRefresh={() => {
        void summary.refetch();
        void billing.refetch();
        void history.refetch();
        void qc.invalidateQueries({ queryKey: ['owner-tenant-summary', userId] });
      }}
    >
      <ScreenHeader title={t.full_name} subtitle={t.phone} />

      <Card bordered>
        <View style={styles.header}>
          <Avatar name={t.full_name} uri={t.profile_photo_url} size={64} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="title" color={colors.ink} numberOfLines={1}>
              {t.full_name}
            </Text>
            <Text variant="caption" color={colors.inkMuted}>
              {t.phone}
            </Text>
            <View style={styles.badges}>
              <Badge label={t.active_stay ? 'Active stay' : 'No active stay'} tone={t.active_stay ? 'success' : 'neutral'} />
              {t.fraud_risk_level ? (
                <Badge
                  label={`Risk ${t.fraud_risk_level}`}
                  tone={t.fraud_risk_level === 'LOW' ? 'success' : 'warn'}
                />
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            title="Call"
            variant="secondary"
            size="sm"
            onPress={() => Linking.openURL(`tel:${t.phone}`).catch(() => undefined)}
          />
          <Button
            title="Invite to app"
            variant="secondary"
            size="sm"
            loading={invite.isPending}
            onPress={() => invite.mutate()}
          />
        </View>
      </Card>

      {t.current_accommodation ? (
        <Card bordered>
          <Text variant="overline" color={colors.inkFaint}>
            Current stay
          </Text>
          <Text variant="title" color={colors.ink} style={{ marginTop: 4 }}>
            {t.current_accommodation.property_name}
          </Text>
          <Text variant="caption" color={colors.inkMuted}>
            Room {t.current_accommodation.room_number ?? '—'} · {t.current_accommodation.city}
          </Text>
          {t.current_accommodation.checkin_at ? (
            <Text variant="captionMuted" color={colors.inkFaint}>
              Since {formatDate(t.current_accommodation.checkin_at)}
            </Text>
          ) : null}
          <View style={styles.actions}>
            <Button title="Check out" size="sm" onPress={() => stack.navigate('OwnerCheckout')} />
            <Button
              title="Collect"
              size="sm"
              variant="secondary"
              onPress={() => stack.navigate('OwnerTabs', { screen: 'OwnerPayments' })}
            />
          </View>
        </Card>
      ) : (
        <Card bordered>
          <Text variant="bodyMuted" color={colors.inkMuted}>
            No active stay. Register them into a room via check-in.
          </Text>
          <Button title="Check in" onPress={() => stack.navigate('OwnerCheckin')} style={{ marginTop: spacing.md }} />
        </Card>
      )}

      <Card bordered>
        <Text variant="overline" color={colors.inkFaint}>
          Billing
        </Text>
        <Text variant="display" color={colors.ink} style={{ marginTop: 4 }}>
          {formatCurrency(pending)}
        </Text>
        <Text variant="caption" color={colors.inkMuted}>
          Pending balance
        </Text>
        {(billing.data?.current_balance.items ?? []).slice(0, 4).map((item) => (
          <View key={item.payment_id} style={styles.billRow}>
            <Text variant="caption" color={colors.ink} style={{ flex: 1 }}>
              {item.reason || titleCase(item.payment_type)}
            </Text>
            <Text variant="label" color={colors.warn}>
              {formatCurrency(item.pending_amount)}
            </Text>
          </View>
        ))}
      </Card>

      <Card bordered>
        <Text variant="overline" color={colors.inkFaint} style={{ marginBottom: spacing.sm }}>
          Stay history ({history.data?.total_stays ?? 0})
        </Text>
        {(history.data?.history ?? []).length === 0 ? (
          <Text variant="bodyMuted" color={colors.inkMuted}>
            No past stays.
          </Text>
        ) : (
          (history.data?.history ?? []).slice(0, 6).map((h) => (
            <View key={h.stay_id} style={styles.histRow}>
              <View style={{ flex: 1 }}>
                <Text variant="label" color={colors.ink}>
                  {h.property_name}
                </Text>
                <Text variant="caption" color={colors.inkMuted}>
                  Room {h.room_number} · {titleCase(h.status)}
                </Text>
              </View>
              <Text variant="captionMuted" color={colors.inkFaint}>
                {formatDate(h.checkin_at)}
              </Text>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
});
