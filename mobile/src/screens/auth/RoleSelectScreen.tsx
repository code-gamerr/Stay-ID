import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark } from '../../components/BrandMark';
import { Text } from '../../components/ui';
import { FadeInUp, PressableScale, Stagger } from '../../components/motion';
import { MeshBackground } from '../../components/motion/MeshBackground';
import { fontFamily, radius, shadow, spacing } from '../../theme';
import { useIsDark, useThemeColors } from '../../theme/ThemeProvider';
import { useAuthNavigation } from '../../navigation/types';

/** Mobile role landing — brand-first composition aligned with web marketing. */
export function RoleSelectScreen() {
  const navigation = useAuthNavigation();
  const colors = useThemeColors();
  const dark = useIsDark();

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: dark ? colors.bg : '#F8F6F3' }]}
      edges={['top', 'bottom']}
    >
      <MeshBackground variant="soft" />
      <View style={styles.content}>
        <FadeInUp>
          <View style={styles.hero}>
            <BrandMark size={64} />
            <Text
              style={[
                styles.tagline,
                { color: colors.brand, fontFamily: fontFamily.sansSemiBold },
              ]}
            >
              Safe stays · Trusted tenants
            </Text>
            <Text style={[styles.headline, { color: colors.ink, fontFamily: fontFamily.displayExtraBold }]}>
              Run your stays.{'\n'}
              <Text style={{ color: colors.brand, fontFamily: fontFamily.displayExtraBold }}>
                Trust every tenant.
              </Text>
            </Text>
            <Text style={[styles.support, { color: colors.inkMuted, fontFamily: fontFamily.sansMedium }]}>
              Identity, beds, rent, and ops — the ERP your PG deserved, now on your phone.
            </Text>
          </View>
        </FadeInUp>

        <Stagger stagger={80} initialDelay={100} style={styles.actions}>
          <RoleCta
            title="Continue as Tenant"
            description="Stay, pay rent, documents & support"
            icon="person-outline"
            primary
            onPress={() => navigation.navigate('TenantLogin')}
          />
          <RoleCta
            title="Continue as PG Owner"
            description="Tenants, check-ins, payments & reports"
            icon="business-outline"
            onPress={() => navigation.navigate('OwnerLogin')}
          />
        </Stagger>

        <FadeInUp delay={260}>
          <Text center style={[styles.legal, { color: colors.inkFaint, fontFamily: fontFamily.sansMedium }]}>
            Encrypted sessions · PIN unlock · Fraud-aware ops
          </Text>
        </FadeInUp>
      </View>
    </SafeAreaView>
  );
}

function RoleCta({
  title,
  description,
  icon,
  primary,
  onPress,
}: {
  title: string;
  description: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  primary?: boolean;
  onPress: () => void;
}) {
  const colors = useThemeColors();

  if (primary) {
    return (
      <PressableScale onPress={onPress} style={[styles.ctaPrimaryWrap, shadow.brand]}>
        <LinearGradient
          colors={[colors.brand, colors.brandDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.ctaPrimary}
        >
          <View style={styles.ctaIconPrimary}>
            <Ionicons name={icon} size={22} color="#FFFFFF" />
          </View>
          <View style={styles.ctaBody}>
            <Text style={[styles.ctaTitle, { color: '#FFFFFF', fontFamily: fontFamily.sansBold }]}>
              {title}
            </Text>
            <Text
              style={[
                styles.ctaDesc,
                { color: 'rgba(255,255,255,0.85)', fontFamily: fontFamily.sansMedium },
              ]}
            >
              {description}
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
        </LinearGradient>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      style={[
        styles.ctaSecondary,
        shadow.soft,
        { backgroundColor: colors.card, borderColor: colors.line },
      ]}
    >
      <View style={[styles.ctaIconSecondary, { backgroundColor: colors.brandSoft }]}>
        <Ionicons name={icon} size={22} color={colors.brand} />
      </View>
      <View style={styles.ctaBody}>
        <Text style={[styles.ctaTitle, { color: colors.ink, fontFamily: fontFamily.sansBold }]}>
          {title}
        </Text>
        <Text style={[styles.ctaDesc, { color: colors.inkMuted, fontFamily: fontFamily.sansMedium }]}>
          {description}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.inkFaint} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing.xl,
    justifyContent: 'center',
    gap: spacing['3xl'],
  },
  hero: {
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  tagline: {
    marginTop: spacing.sm,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  headline: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
    marginTop: spacing.xs,
  },
  support: {
    fontSize: 16,
    lineHeight: 24,
    maxWidth: 340,
    marginTop: spacing.xs,
  },
  actions: {
    gap: spacing.md,
  },
  ctaPrimaryWrap: {
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  ctaPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.xl,
  },
  ctaSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
  ctaIconPrimary: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  ctaIconSecondary: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBody: { flex: 1, minWidth: 0 },
  ctaTitle: { fontSize: 16, letterSpacing: -0.2 },
  ctaDesc: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  legal: {
    fontSize: 12,
    letterSpacing: 0.1,
  },
});
