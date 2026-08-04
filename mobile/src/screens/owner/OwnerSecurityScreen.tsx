import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Badge, Button, Card, EmptyState, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { Stagger } from '../../components/motion';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatDate, timeAgo } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import {
  approveOwnerDeviceVerification,
  fetchOwnerDeviceVerifications,
  rejectOwnerDeviceVerification,
} from '../../api/owner';

export function OwnerSecurityScreen() {
  const colors = useThemeColors();
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ['owner-device-verifications'],
    queryFn: fetchOwnerDeviceVerifications,
  });

  const approve = useMutation({
    mutationFn: approveOwnerDeviceVerification,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['owner-device-verifications'] });
      appDialog.toast('Device approved', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Approve failed',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const reject = useMutation({
    mutationFn: rejectOwnerDeviceVerification,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['owner-device-verifications'] });
      appDialog.toast('Device rejected', 'neutral');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Reject failed',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const rows = list.data ?? [];

  return (
    <Screen scroll refreshing={list.isRefetching} onRefresh={() => list.refetch()}>
      <ScreenHeader
        title="Device security"
        subtitle="Approve or reject unrecognized tenant-app sign-ins — same as web Security."
      />

      {list.isLoading ? (
        <Loader label="Loading requests…" />
      ) : rows.length === 0 ? (
        <Card bordered>
          <EmptyState
            icon="shield-checkmark-outline"
            title="No pending devices"
            description="When a tenant signs in from a new phone, the request appears here."
          />
        </Card>
      ) : (
        <Stagger stagger={45} style={{ gap: spacing.md }}>
          {rows.map((r) => (
            <Card key={r.verification_id} bordered>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text variant="label" color={colors.ink}>
                    {r.tenant_name ?? 'Tenant'}
                  </Text>
                  <Text variant="caption" color={colors.inkMuted}>
                    {r.tenant_phone ?? '—'}
                  </Text>
                  <Text variant="captionMuted" color={colors.inkFaint} style={{ marginTop: 4 }}>
                    {r.device_label ?? 'Unknown device'}
                    {r.ip_address ? ` · ${r.ip_address}` : ''}
                  </Text>
                  <Badge label={`Requested ${timeAgo(r.requested_at)}`} tone="warn" style={{ marginTop: spacing.sm }} />
                  <Text variant="captionMuted" color={colors.inkFaint}>
                    Expires {formatDate(r.expires_at)}
                  </Text>
                </View>
              </View>
              <View style={styles.actions}>
                <Button
                  title="Approve"
                  size="sm"
                  onPress={() => approve.mutate(r.verification_id)}
                  loading={approve.isPending && approve.variables === r.verification_id}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Reject"
                  size="sm"
                  variant="danger"
                  onPress={() => reject.mutate(r.verification_id)}
                  loading={reject.isPending && reject.variables === r.verification_id}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          ))}
        </Stagger>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
});
