import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontFamily, spacing } from '../../theme';
import { hapticHeavy, hapticLight, hapticMedium, hapticSuccess } from '../../lib/haptics';

const logoSource = require('../../../assets/logo.png');
const LOGO_ASPECT = 1008 / 870;

type Props = {
  onFinish: () => void;
};

/**
 * BookMyShow-style cold open:
 * dark stage → oversized logo slam → white flash → wordmark settle → soft exit.
 * Timed haptics on slam / brand / dismiss.
 */
export function BrandSplash({ onFinish }: Props) {
  const insets = useSafeAreaInsets();

  const stage = useSharedValue(0);
  const logoScale = useSharedValue(2.55);
  const logoOpacity = useSharedValue(0);
  const flash = useSharedValue(0);
  const ring = useSharedValue(0);
  const wordOpacity = useSharedValue(0);
  const wordY = useSharedValue(22);
  const tagOpacity = useSharedValue(0);
  const exit = useSharedValue(1);
  const glow = useSharedValue(0);

  useEffect(() => {
    void hapticLight();

    // Beat 1 — slam logo in (zoom out into place)
    logoOpacity.value = withTiming(1, { duration: 90 });
    logoScale.value = withSpring(
      1,
      { damping: 14, stiffness: 160, mass: 0.85 },
      (finished) => {
        if (finished) runOnJS(hapticHeavy)();
      },
    );

    // White flash + expanding ring on impact
    flash.value = withDelay(
      180,
      withSequence(
        withTiming(0.72, { duration: 70, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 320, easing: Easing.inOut(Easing.quad) }),
      ),
    );
    ring.value = withDelay(
      160,
      withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }),
    );
    glow.value = withDelay(
      200,
      withSequence(
        withTiming(1, { duration: 180 }),
        withTiming(0.35, { duration: 500 }),
      ),
    );

    // Beat 2 — wordmark rises
    wordOpacity.value = withDelay(420, withTiming(1, { duration: 320 }));
    wordY.value = withDelay(
      420,
      withSpring(0, { damping: 16, stiffness: 180 }, (finished) => {
        if (finished) runOnJS(hapticMedium)();
      }),
    );

    // Beat 3 — tagline
    tagOpacity.value = withDelay(720, withTiming(1, { duration: 280 }));

    // Soft stage warm (teal wash under dark)
    stage.value = withDelay(100, withTiming(1, { duration: 700 }));

    // Exit
    exit.value = withDelay(
      1550,
      withTiming(0, { duration: 320, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) {
          runOnJS(hapticSuccess)();
          runOnJS(onFinish)();
        }
      }),
    );
  }, [
    exit,
    flash,
    glow,
    logoOpacity,
    logoScale,
    onFinish,
    ring,
    stage,
    tagOpacity,
    wordOpacity,
    wordY,
  ]);

  const rootStyle = useAnimatedStyle(() => ({
    opacity: exit.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flash.value,
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(ring.value, [0, 0.2, 1], [0, 0.45, 0], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(ring.value, [0, 1], [0.55, 2.4], Extrapolation.CLAMP) }],
  }));

  const wordStyle = useAnimatedStyle(() => ({
    opacity: wordOpacity.value,
    transform: [{ translateY: wordY.value }],
  }));

  const tagStyle = useAnimatedStyle(() => ({
    opacity: tagOpacity.value,
  }));

  const washStyle = useAnimatedStyle(() => ({
    opacity: interpolate(stage.value, [0, 1], [0, 0.55], Extrapolation.CLAMP),
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value * 0.55,
    transform: [{ scale: interpolate(glow.value, [0, 1], [0.85, 1.15], Extrapolation.CLAMP) }],
  }));

  const markW = 132;
  const markH = markW / LOGO_ASPECT;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, rootStyle]} pointerEvents="none">
      {/* Cold black stage */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#050507' }]} />

      {/* Teal wash rises after slam */}
      <Animated.View style={[StyleSheet.absoluteFill, washStyle]}>
        <LinearGradient
          colors={['#0F766E', '#0D9488', '#050507']}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <View
        style={[
          styles.stage,
          {
            paddingTop: Math.max(insets.top, spacing.xl),
            paddingBottom: Math.max(insets.bottom, spacing['3xl']) + 48,
          },
        ]}
      >
        <View style={styles.markBlock}>
          <Animated.View style={[styles.glow, glowStyle]} />
          <Animated.View style={[styles.ring, ringStyle]} />

          <Animated.View style={[styles.logoMark, { width: markW, height: markH }, logoStyle]}>
            <Image
              source={logoSource}
              style={{ width: markW, height: markH }}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        <Animated.Text style={[styles.wordmark, wordStyle]}>nexStayIn</Animated.Text>
        <Animated.Text style={[styles.tagline, tagStyle]}>Safe stays · Trusted tenants</Animated.Text>
      </View>

      {/* Impact flash */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.flash, flashStyle]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 80,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  markBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  glow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(45, 212, 191, 0.35)',
  },
  ring: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  logoMark: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  wordmark: {
    color: '#F8FAFC',
    fontSize: 34,
    letterSpacing: -0.8,
    fontFamily: fontFamily.displayExtraBold,
    textAlign: 'center',
  },
  tagline: {
    marginTop: spacing.sm,
    color: 'rgba(248,250,252,0.78)',
    fontSize: 14,
    fontFamily: fontFamily.sansMedium,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  flash: {
    backgroundColor: '#FFFFFF',
    zIndex: 90,
  },
});
