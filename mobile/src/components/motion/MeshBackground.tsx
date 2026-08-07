import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { mesh } from '../../theme';
import { useIsDark, useThemeColors } from '../../theme/ThemeProvider';

type Props = {
  style?: StyleProp<ViewStyle>;
  variant?: 'auth' | 'soft';
};

function SoftOrb({
  style,
  duration,
  fromScale = 1,
  toScale = 1.06,
  fromOpacity = 0.35,
  toOpacity = 0.55,
}: {
  style?: StyleProp<ViewStyle>;
  duration: number;
  fromScale?: number;
  toScale?: number;
  fromOpacity?: number;
  toOpacity?: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [duration, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const t = progress.value;
    return {
      opacity: fromOpacity + (toOpacity - fromOpacity) * t,
      transform: [{ scale: fromScale + (toScale - fromScale) * t }],
    };
  });

  return <Animated.View style={[style, animatedStyle]} />;
}

/** Soft forest-green atmosphere for auth / marketing surfaces. */
export function MeshBackground({ style, variant = 'soft' }: Props) {
  const dark = useIsDark();
  const colors = useThemeColors();

  if (variant === 'auth') {
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }, style]} pointerEvents="none">
        <LinearGradient
          colors={[...(dark ? mesh.authDark : mesh.auth)]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <SoftOrb
          style={[styles.orb, styles.orbA]}
          duration={4200}
          fromScale={0.92}
          toScale={1.04}
          fromOpacity={0.28}
          toOpacity={0.48}
        />
        <SoftOrb
          style={[styles.orb, styles.orbB]}
          duration={5200}
          fromScale={1}
          toScale={1.03}
          fromOpacity={0.2}
          toOpacity={0.38}
        />
      </View>
    );
  }

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }, style]} pointerEvents="none">
      <LinearGradient
        colors={[...(dark ? mesh.dark : mesh.light)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.75 }}
        style={StyleSheet.absoluteFill}
      />
      <SoftOrb
        style={[
          styles.softOrb,
          styles.softOrbA,
          { backgroundColor: dark ? 'rgba(45,212,191,0.16)' : 'rgba(13,148,136,0.12)' },
        ]}
        duration={4800}
      />
      <SoftOrb
        style={[
          styles.softOrb,
          styles.softOrbB,
          { backgroundColor: dark ? 'rgba(20,184,166,0.12)' : 'rgba(15,118,110,0.08)' },
        ]}
        duration={5600}
        fromOpacity={0.25}
        toOpacity={0.45}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  orbA: { width: 220, height: 220, top: -40, right: -60 },
  orbB: { width: 160, height: 160, bottom: 120, left: -40 },
  softOrb: {
    position: 'absolute',
    borderRadius: 999,
  },
  softOrbA: { width: 280, height: 280, top: -80, right: -80 },
  softOrbB: { width: 220, height: 220, bottom: -40, left: -70 },
});
