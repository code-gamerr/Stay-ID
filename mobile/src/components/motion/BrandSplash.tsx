import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandMark } from '../BrandMark';
import { Text } from '../ui';
import { colors, fontFamily, gradients, spacing } from '../../theme';

type Props = {
  onFinish: () => void;
  holdMs?: number;
};

/** Short, calm brand open — fade only, no bounce. */
export function BrandSplash({ onFinish, holdMs = 700 }: Props) {
  const opacity = useSharedValue(0);
  const exit = useSharedValue(1);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) });
    exit.value = withDelay(
      holdMs,
      withTiming(0, { duration: 240, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(onFinish)();
      }),
    );
  }, [exit, holdMs, onFinish, opacity]);

  const rootStyle = useAnimatedStyle(() => ({
    opacity: opacity.value * exit.value,
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, rootStyle]} pointerEvents="none">
      <LinearGradient
        colors={[...gradients.brandDiagonal]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.center}>
        <BrandMark size={64} showWordmark={false} />
        <View style={styles.word}>
          <Text
            style={{
              color: colors.white,
              fontSize: 30,
              fontFamily: fontFamily.displayExtraBold,
              letterSpacing: -0.6,
            }}
          >
            StayID
          </Text>
          <Text variant="caption" color="rgba(255,255,255,0.8)" style={{ marginTop: 4 }}>
            Identity you can trust
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

/** Unused burst kept minimal for API compat */
export function SuccessBurst({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return null;
}

const styles = StyleSheet.create({
  root: {
    zIndex: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  word: {
    alignItems: 'center',
  },
});
