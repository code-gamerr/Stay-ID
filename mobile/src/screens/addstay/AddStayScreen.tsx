import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Share, StyleSheet, View } from 'react-native';
import { StayIdCard } from '../../components/StayIdCard';
import { Button, Card, IconTile, Screen, ScreenHeader, Text } from '../../components/ui';
import { colors, spacing } from '../../theme';
import { fetchTenantMe } from '../../api/queries';

const STEPS = [
  {
    icon: 'share-outline' as const,
    title: 'Share your nexStayIn',
    body: 'Give your nexStayIn number to your new PG owner so they can find your verified profile.',
  },
  {
    icon: 'person-add-outline' as const,
    title: 'Owner checks you in',
    body: 'Your PG owner registers your room and check-in date on their nexStayIn dashboard.',
  },
  {
    icon: 'checkmark-done-outline' as const,
    title: 'Stay appears here',
    body: 'Your new stay shows up automatically — pay rent, raise issues and track everything.',
  },
];

export function AddStayScreen() {
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });
  const stayIdNo = `nexStayIn ${(me.data?.identity_user_id || '000000').replace(/-/g, '').slice(-6).toUpperCase()}`;

  const share = () =>
    Share.share({
      message: `Add me to your PG on nexStayIn. My nexStayIn is ${stayIdNo} (${me.data?.profile.full_name ?? ''}).`,
    });

  return (
    <Screen scroll>
      <ScreenHeader title="Add a Stay" subtitle="Joining a new PG or hostel? Here's how." />

      <StayIdCard stayId={stayIdNo} name={me.data?.profile.full_name} overline="Your nexStayIn" />

      <Card padded={false}>
        {STEPS.map((s, i) => (
          <View key={s.title} style={[styles.step, i > 0 && styles.stepDivider]}>
            <IconTile icon={s.icon} size={44} />
            <View style={{ flex: 1 }}>
              <Text variant="label">{`${i + 1}. ${s.title}`}</Text>
              <Text variant="caption" style={{ marginTop: 2 }}>
                {s.body}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      <Button
        title="Share my nexStayIn"
        onPress={share}
        leftIcon={<Ionicons name="share-social-outline" size={18} color={colors.white} />}
      />

      <View style={styles.note}>
        <Ionicons name="information-circle-outline" size={16} color={colors.inkFaint} />
        <Text variant="captionMuted" style={{ flex: 1 }}>
          For your security, only a PG owner can add a stay to your profile during check-in.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: spacing.md, padding: spacing.lg, alignItems: 'center' },
  stepDivider: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  note: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', paddingHorizontal: spacing.xs },
});
