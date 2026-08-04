import { Children, type ComponentProps, type ReactNode, useEffect } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn as ReFadeIn,
  FadeInUp as ReFadeInUp,
  FadeOut as ReFadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Screen } from '../ui/Screen';

/** Quiet, product-grade motion — Linear / Wallet style, not bouncey. */
const EASE = Easing.out(Easing.cubic);
const DURATION = 200;

export const motion = {
  duration: DURATION,
  easeOut: EASE,
};

type FadeProps = {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
};

/** Soft opacity only — default for most content */
export function EnterFade({ children, delay = 0, style }: FadeProps) {
  return (
    <Animated.View
      entering={ReFadeIn.delay(delay).duration(DURATION).easing(EASE)}
      exiting={ReFadeOut.duration(120)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/** Very slight rise (6px) — never a big spring leap */
export function EnterUp({ children, delay = 0, style }: FadeProps) {
  return (
    <Animated.View
      entering={ReFadeInUp.delay(delay).duration(DURATION).easing(EASE).withInitialValues({
        opacity: 0,
        transform: [{ translateY: 6 }],
      })}
      exiting={ReFadeOut.duration(120)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

export const FadeIn = EnterFade;
export const FadeInUp = EnterUp;

type StaggerProps = {
  children: ReactNode;
  stagger?: number;
  initialDelay?: number;
  style?: StyleProp<ViewStyle>;
};

/** Tight stagger — fade only, no bounce */
export function Stagger({
  children,
  stagger = 35,
  initialDelay = 0,
  style,
  itemStyle,
}: StaggerProps & { itemStyle?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View style={[{ gap: 24 }, style]} layout={LinearTransition.duration(180)}>
      {Children.map(children, (child, i) => (
        <EnterFade key={i} delay={initialDelay + i * stagger} style={itemStyle}>
          {child}
        </EnterFade>
      ))}
    </Animated.View>
  );
}

type PressableScaleProps = {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  hitSlop?: number | { top?: number; bottom?: number; left?: number; right?: number };
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PressableScale({
  children,
  onPress,
  disabled,
  style,
  scaleTo = 0.985,
  hitSlop,
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={onPress}
      hitSlop={hitSlop}
      onPressIn={() => {
        scale.value = withTiming(scaleTo, { duration: 90, easing: EASE });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: 140, easing: EASE });
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

export function SkeletonPulse({
  height = 16,
  width = '100%',
  radius = 10,
  style,
}: {
  height?: number;
  width?: number | `${number}%`;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.75, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { height, width: width as number | undefined, borderRadius: radius },
        style,
        animatedStyle,
      ]}
    />
  );
}

export function Pulse({
  children,
  style,
  duration = 1400,
  min = 0.55,
  max = 1,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  duration?: number;
  min?: number;
  max?: number;
}) {
  const opacity = useSharedValue(min);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(max, { duration, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [duration, max, min, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

/** Kept for API compat — no bounce, just renders children */
export function AttentionPulse({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Animated.View style={style}>{children}</Animated.View>;
}

export function EnterZoom({ children, delay = 0, style }: FadeProps) {
  return (
    <EnterFade delay={delay} style={style}>
      {children}
    </EnterFade>
  );
}

export function EnterDown({ children, delay = 0, style }: FadeProps) {
  return (
    <EnterFade delay={delay} style={style}>
      {children}
    </EnterFade>
  );
}

export function AnimatedScreen({
  children,
  ...screenProps
}: ComponentProps<typeof Screen> & { children: ReactNode }) {
  return (
    <Screen {...screenProps}>
      <EnterFade delay={0}>{children}</EnterFade>
    </Screen>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: '#E4E6EE',
  },
});
