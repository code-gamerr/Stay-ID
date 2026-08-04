import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark } from '../../components/BrandMark';
import { IconTile, Text } from '../../components/ui';
import { FadeInUp, PressableScale, Stagger } from '../../components/motion';
import { MeshBackground } from '../../components/motion/MeshBackground';
import { colors, radius, shadow, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { useAuthNavigation } from '../../navigation/types';

export function RoleSelectScreen() {
  const navigation = useAuthNavigation();
  const themeColors = useThemeColors();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.bg }]}>
      <MeshBackground variant="soft" />
      <View style={styles.content}>
        <FadeInUp>
          <View style={styles.header}>
            <BrandMark size={48} />
            <Text variant="display" style={styles.title} color={themeColors.ink}>
              Welcome to StayID
            </Text>
            <Text variant="bodyMuted" color={themeColors.inkMuted}>
              Choose how you'd like to continue.
            </Text>
          </View>
        </FadeInUp>

        <Stagger stagger={90} initialDelay={120} style={styles.cards}>
          <RoleCard
            icon="person"
            title="I'm a Tenant"
            description="View your stay, pay rent, manage documents and raise issues."
            onPress={() => navigation.navigate('TenantLogin')}
          />
          <RoleCard
            icon="business"
            title="I'm a PG Owner"
            description="Manage properties, tenants, check-ins, payments and reports."
            onPress={() => navigation.navigate('OwnerLogin')}
          />
        </Stagger>

        <FadeInUp delay={280}>
          <Text variant="captionMuted" center style={styles.legal} color={themeColors.inkFaint}>
            Your data is encrypted and secure.
          </Text>
        </FadeInUp>
      </View>
    </SafeAreaView>
  );
}

function RoleCard({
  icon,
  title,
  description,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
  onPress: () => void;
}) {
  const themeColors = useThemeColors();
  return (
    <PressableScale onPress={onPress} style={[styles.card, shadow.card, { backgroundColor: themeColors.card, borderColor: themeColors.line }]}>
      <IconTile icon={icon} size={52} />
      <View style={styles.cardBody}>
        <Text variant="title" color={themeColors.ink}>
          {title}
        </Text>
        <Text variant="caption" color={themeColors.inkMuted} style={{ marginTop: 2 }}>
          {description}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={themeColors.inkFaint} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, padding: spacing.xl, justifyContent: 'center', gap: spacing['3xl'] },
  header: { gap: spacing.sm, alignItems: 'flex-start' },
  title: { marginTop: spacing.md },
  cards: { gap: spacing.lg },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  cardBody: { flex: 1 },
  legal: { marginTop: spacing.lg },
});
