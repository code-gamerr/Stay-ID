import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { StayIdCard } from '../../components/StayIdCard';
import { Badge, Card, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { colors, radius, spacing } from '../../theme';
import { fetchTenantMe } from '../../api/queries';

export function StayIdScreen() {
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });
  const profile = me.data?.profile;
  const stayIdNo = `nexStayIn ${(me.data?.identity_user_id || '000000').replace(/-/g, '').slice(-6).toUpperCase()}`;

  const checks = [
    { label: 'Aadhaar', ok: profile?.aadhaar_verified },
    { label: 'PAN Card', ok: profile?.pan_verified },
    { label: 'Police Verification', ok: profile?.police_verified },
    { label: 'Address Proof', ok: profile?.address_verified },
  ];

  return (
    <Screen scroll padded={false}>
      <View style={styles.padded}>
        <ScreenHeader title="My Identity" />
      </View>

      {me.isLoading || !profile ? (
        <Loader />
      ) : (
        <View style={styles.padded}>
          <StayIdCard
            stayId={stayIdNo}
            name={profile.full_name}
            overline="nexStayIn Digital Identity"
            nameFirst
            topRight={<Ionicons name="shield-checkmark" size={22} color={colors.white} />}
            footer={
              <View style={styles.cardMeta}>
                <Meta label="Phone" value={profile.phone || '—'} />
                <View style={styles.metaDivider} />
                <Meta label="City" value={profile.city || '—'} />
              </View>
            }
          >
            <View style={styles.qrWrap}>
              <View style={styles.qrBox}>
                <Ionicons name="qr-code" size={104} color={colors.brand} />
              </View>
            </View>
          </StayIdCard>

          <Card style={styles.section}>
            <Text variant="overline" style={{ marginBottom: spacing.sm }}>
              Verification Status
            </Text>
            {checks.map((c, i) => (
              <View key={c.label} style={[styles.checkRow, i < checks.length - 1 && styles.checkDivider]}>
                <Ionicons
                  name={c.ok ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={c.ok ? colors.success : colors.inkFaint}
                />
                <Text variant="body" style={{ flex: 1 }}>
                  {c.label}
                </Text>
                <Badge label={c.ok ? 'Verified' : 'Pending'} tone={c.ok ? 'success' : 'neutral'} />
              </View>
            ))}
          </Card>

          <View style={styles.note}>
            <Ionicons name="lock-closed" size={14} color={colors.inkFaint} />
            <Text variant="captionMuted" style={{ flex: 1 }}>
              Your identity is encrypted and shared only with PG owners you stay with.
            </Text>
          </View>
        </View>
      )}
    </Screen>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text variant="captionMuted" color="rgba(255,255,255,0.7)">
        {label}
      </Text>
      <Text variant="label" color={colors.white} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacing.lg },
  qrWrap: { alignItems: 'center', marginVertical: spacing.xl },
  qrBox: {
    width: 160,
    height: 160,
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  metaDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.2)' },
  section: { marginTop: spacing.lg },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  checkDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
});
