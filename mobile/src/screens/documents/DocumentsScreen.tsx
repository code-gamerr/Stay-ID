import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { Badge, Card, IconTile, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { colors, radius, spacing } from '../../theme';
import { appDialog } from '../../store/overlay';
import { fetchTenantMe } from '../../api/queries';

type DocKey = 'aadhaar' | 'pan' | 'police' | 'address' | 'photo';

const DOC_META: Record<DocKey, { label: string; icon: React.ComponentProps<typeof Ionicons>['name']; color: string; bg: string }> = {
  aadhaar: { label: 'Aadhaar Card', icon: 'card-outline', color: colors.brand, bg: colors.brandSoft },
  pan: { label: 'PAN Card', icon: 'card-outline', color: colors.info, bg: colors.infoSoft },
  police: { label: 'Police Verification', icon: 'shield-checkmark-outline', color: colors.success, bg: colors.successSoft },
  address: { label: 'Address Proof', icon: 'location-outline', color: colors.warn, bg: colors.warnSoft },
  photo: { label: 'Profile Photo', icon: 'person-outline', color: colors.brand, bg: colors.brandSoft },
};

export function DocumentsScreen() {
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });
  const profile = me.data?.profile;

  const docs: { key: DocKey; verified: boolean }[] = [
    { key: 'aadhaar', verified: !!profile?.aadhaar_verified },
    { key: 'pan', verified: !!profile?.pan_verified },
    { key: 'police', verified: !!profile?.police_verified },
    { key: 'address', verified: !!profile?.address_verified },
    { key: 'photo', verified: !!profile?.profile_photo_url },
  ];

  const explainOwnerManaged = () =>
    void appDialog.alert({
      title: 'Managed by your PG owner',
      message:
        'Documents are uploaded and verified by your PG owner during check-in. Contact them to add or update a document.',
      icon: 'document-text-outline',
      iconTone: 'brand',
    });

  return (
    <Screen scroll padded={false} refreshing={me.isRefetching} onRefresh={() => me.refetch()}>
      <View style={styles.padded}>
        <ScreenHeader title="My Documents" />
        <Text variant="bodyMuted" style={{ marginBottom: spacing.md }}>
          Manage your documents in one place.
        </Text>
      </View>

      {me.isLoading ? (
        <Loader />
      ) : (
        <View style={[styles.padded, styles.grid]}>
          {docs.map((d) => {
            const meta = DOC_META[d.key];
            return (
              <Pressable key={d.key} style={styles.cell} onPress={explainOwnerManaged}>
                <Card style={styles.docCard}>
                  <IconTile icon={meta.icon} color={meta.color} background={meta.bg} size={46} />
                  <Text variant="label" style={{ marginTop: spacing.md }} numberOfLines={2}>
                    {meta.label}
                  </Text>
                  <Badge
                    label={d.verified ? 'Verified' : 'Pending'}
                    tone={d.verified ? 'success' : 'neutral'}
                    style={{ marginTop: spacing.sm }}
                    leftIcon={
                      d.verified ? (
                        <Ionicons name="checkmark-circle" size={11} color={colors.success} />
                      ) : undefined
                    }
                  />
                </Card>
              </Pressable>
            );
          })}

          <Pressable style={styles.cell} onPress={explainOwnerManaged}>
            <View style={styles.addCard}>
              <Ionicons name="add-circle-outline" size={30} color={colors.brand} />
              <Text variant="label" color={colors.brand} style={{ marginTop: spacing.sm }}>
                Add Document
              </Text>
            </View>
          </Pressable>
        </View>
      )}

      <View style={[styles.padded, styles.note]}>
        <Ionicons name="lock-closed" size={14} color={colors.inkFaint} />
        <Text variant="captionMuted" style={{ flex: 1 }}>
          All documents are encrypted and securely stored.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cell: { width: '47%', flexGrow: 1 },
  docCard: { alignItems: 'flex-start', minHeight: 128 },
  addCard: {
    minHeight: 128,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.brandSoft,
    borderStyle: 'dashed',
    backgroundColor: colors.brandSofter,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
});
