import { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark } from '../../components/BrandMark';
import { Button, Text } from '../../components/ui';
import { FadeInUp, PressableScale } from '../../components/motion';
import { MeshBackground } from '../../components/motion/MeshBackground';
import { gradients, radius, shadow, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session';

const { width } = Dimensions.get('window');

type Slide = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
};

const SLIDES: Slide[] = [
  {
    icon: 'shield-checkmark',
    title: 'Secure Identity',
    description:
      'Your verified nexStayIn travels with you across PGs, hostels, and co-living — private and trusted.',
  },
  {
    icon: 'card-outline',
    title: 'Easy Payments',
    description: 'Pay rent, track dues, and keep receipts in one place — the same billing as the web app.',
  },
  {
    icon: 'construct-outline',
    title: 'Raise Requests',
    description: 'Maintenance, complaints, and support — track progress until they are resolved.',
  },
];

function Dot({ active }: { active: boolean }) {
  const themeColors = useThemeColors();
  const widthSv = useSharedValue(active ? 22 : 8);

  useEffect(() => {
    widthSv.value = withSpring(active ? 22 : 8, { damping: 16, stiffness: 220 });
  }, [active, widthSv]);

  const style = useAnimatedStyle(() => ({ width: widthSv.value }));

  return (
    <Animated.View
      style={[
        styles.dot,
        style,
        { backgroundColor: active ? themeColors.brand : themeColors.line },
      ]}
    />
  );
}

export function OnboardingScreen() {
  const colors = useThemeColors();
  const setOnboardingDone = useSessionStore((s) => s.setOnboardingDone);
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(next);
  };

  const goNext = () => {
    if (index < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: width * (index + 1), animated: true });
    } else {
      setOnboardingDone(true);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
      <MeshBackground variant="soft" />
      <View style={styles.topBar}>
        <BrandMark size={38} />
        <PressableScale onPress={() => setOnboardingDone(true)}>
          <Text variant="label" color={colors.inkMuted}>
            Skip
          </Text>
        </PressableScale>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        style={styles.flex}
      >
        {SLIDES.map((slide, i) => (
          <View key={slide.title} style={[styles.slide, { width }]}>
            <LinearGradient
              colors={gradients.brandDiagonal}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.illustration,
                { opacity: index === i ? 1 : 0.55, transform: [{ scale: index === i ? 1 : 0.92 }] },
              ]}
            >
              <Ionicons name={slide.icon} size={92} color="#FFFFFF" />
            </LinearGradient>
            <FadeInUp key={`t-${index}-${i}`} delay={40}>
              <Text variant="display" center style={styles.title} color={colors.ink}>
                {slide.title}
              </Text>
            </FadeInUp>
            <FadeInUp delay={90}>
              <Text variant="bodyMuted" center style={styles.description} color={colors.inkMuted}>
                {slide.description}
              </Text>
            </FadeInUp>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <Dot key={i} active={i === index} />
          ))}
        </View>
        <Button
          title={index === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          onPress={goNext}
          size="lg"
          rightIcon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
        />
        <PressableScale style={styles.loginRow} onPress={() => setOnboardingDone(true)}>
          <Text variant="bodyMuted" color={colors.inkMuted}>
            Already have an account?{' '}
          </Text>
          <Text variant="label" color={colors.brand}>
            Log in
          </Text>
        </PressableScale>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  illustration: {
    width: width * 0.62,
    height: width * 0.62,
    borderRadius: radius['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    ...shadow.brand,
  },
  title: {
    fontSize: 30,
    lineHeight: 38,
  },
  description: {
    maxWidth: 320,
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: spacing.xs,
    alignItems: 'center',
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
