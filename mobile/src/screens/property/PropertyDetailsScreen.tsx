import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { Badge, Button, Card, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { colors, gradients, radius, spacing } from '../../theme';
import { formatDate } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import { fetchTenantMe, requestTenantCheckout } from '../../api/queries';

export function PropertyDetailsScreen() {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });

  const checkout = useMutation({
    mutationFn: requestTenantCheckout,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-me'] });
      appDialog.toast('Check-out requested', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not request check-out',
        message: getApiErrorMessage(err, 'Try again later.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const stay = me.data?.profile.current_accommodation;
  const active = me.data?.billing_summary.active_stay;
  const isCheckoutPending = active?.status === 'CHECKOUT_PENDING';

  return (
    <Screen scroll padded={false}>
      <View style={styles.padded}>
        <ScreenHeader title="Property Details" />
      </View>

      {me.isLoading ? (
        <Loader />
      ) : !stay ? (
        <View style={styles.padded}>
          <Card>
            <Text variant="title" center>
              No active stay
            </Text>
            <Text variant="bodyMuted" center style={{ marginTop: 6 }}>
              You don't have an active accommodation right now.
            </Text>
          </Card>
        </View>
      ) : (
        <View style={styles.padded}>
          <LinearGradient colors={gradients.brandDiagonal} style={styles.banner}>
            <Ionicons name="business" size={64} color="rgba(255,255,255,0.9)" />
          </LinearGradient>

          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text variant="h1">{stay.property_name}</Text>
              <Text variant="bodyMuted">
                {[stay.city, stay.state].filter(Boolean).join(', ') || stay.property_type_label || '—'}
              </Text>
            </View>
            <Badge label={isCheckoutPending ? 'Checkout pending' : 'Active'} tone={isCheckoutPending ? 'warn' : 'success'} />
          </View>

          <Card style={styles.section}>
            <Text variant="overline" style={styles.sectionLabel}>
              Property Info
            </Text>
            <InfoRow icon="home-outline" label="Type" value={stay.property_type_label || '—'} />
            <InfoRow icon="location-outline" label="Address" value={stay.address || '—'} />
            <InfoRow
              icon="map-outline"
              label="City / State"
              value={[stay.city, stay.state].filter(Boolean).join(', ') || '—'}
              last
            />
          </Card>

          <Card style={styles.section}>
            <Text variant="overline" style={styles.sectionLabel}>
              Stay Duration
            </Text>
            <InfoRow icon="calendar-outline" label="Checked in" value={formatDate(stay.checkin_at)} />
            <InfoRow icon="time-outline" label="Status" value="Present" last />
          </Card>

          <Card style={styles.section}>
            <Text variant="overline" style={styles.sectionLabel}>
              Room Details
            </Text>
            <InfoRow icon="bed-outline" label="Room number" value={stay.room_number || '—'} last />
          </Card>

          {isCheckoutPending ? (
            <Card style={[styles.section, styles.pendingCard]}>
              <Text variant="label" color={colors.warn}>
                Check-out requested — waiting on your PG owner to confirm.
              </Text>
            </Card>
          ) : (
            <Button
              title="Request check-out"
              variant="secondary"
              loading={checkout.isPending}
              onPress={async () => {
                const ok = await appDialog.confirm({
                  title: 'Request check-out?',
                  message: 'Your PG owner will be notified to start your check-out.',
                  icon: 'log-out-outline',
                  iconTone: 'warn',
                  confirmLabel: 'Request',
                  cancelLabel: 'Cancel',
                });
                if (ok) checkout.mutate();
              }}
              style={styles.section}
            />
          )}
        </View>
      )}
    </Screen>
  );
}

function InfoRow({
  icon,
  label,
  value,
  last,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !last && styles.infoDivider]}>
      <Ionicons name={icon} size={18} color={colors.inkFaint} />
      <Text variant="bodyMuted" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text variant="label" style={styles.infoValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacing.lg },
  banner: {
    height: 170,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  section: { marginTop: spacing.lg },
  sectionLabel: { marginBottom: spacing.sm },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  infoDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  infoValue: { flex: 1.4, textAlign: 'right' },
  pendingCard: { backgroundColor: colors.warnSoft, borderColor: colors.warnSoft },
});
