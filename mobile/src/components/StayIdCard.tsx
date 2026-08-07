import { type ReactNode, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Badge, Text } from './ui';
import { PressableScale } from './motion';
import { colors, fontFamily, gradients, radius, shadow, spacing } from '../theme';

type Props = {
  stayId: string;
  name?: string;
  overline?: string;
  verified?: boolean;
  /** Show name above nexStayIn (identity detail). Default: nexStayIn then name. */
  nameFirst?: boolean;
  topRight?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  onViewIdentity?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function StayIdCard({
  stayId,
  name,
  overline = 'Your nexStayIn',
  verified = false,
  nameFirst = false,
  topRight,
  children,
  footer,
  onViewIdentity,
  style,
}: Props) {
  const enter = useSharedValue(0);
  const shine = useSharedValue(0);

  useEffect(() => {
    enter.value = withSpring(1, { damping: 14, stiffness: 180 });
    shine.value = withRepeat(
      withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [enter, shine]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [
      { translateY: (1 - enter.value) * 14 },
      { scale: 0.98 + enter.value * 0.02 },
    ],
  }));

  const shineStyle = useAnimatedStyle(() => ({
    opacity: 0.15 + shine.value * 0.25,
    transform: [{ translateX: -36 + shine.value * 116 }, { rotate: '18deg' }],
  }));

  const idBlock = (
    <Text style={styles.idNumber} numberOfLines={1}>
      {stayId}
    </Text>
  );
  const nameBlock = name ? (
    <Text
      variant={nameFirst ? 'h2' : 'body'}
      color={nameFirst ? colors.white : 'rgba(255,255,255,0.9)'}
      center={nameFirst}
      style={nameFirst ? undefined : { marginTop: 2 }}
    >
      {name}
    </Text>
  ) : null;

  return (
    <Animated.View style={cardStyle}>
      <LinearGradient
        colors={gradients.brandDiagonal}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, shadow.brand, style]}
      >
        <Animated.View style={[styles.shine, shineStyle]} />
        <View style={styles.top}>
          <Text variant="overline" color="rgba(255,255,255,0.85)">
            {overline}
          </Text>
          {topRight ??
            (verified ? (
              <Badge
                label="Verified"
                tone="success"
                leftIcon={<Ionicons name="checkmark-circle" size={12} color={colors.success} />}
              />
            ) : null)}
        </View>

        {children}

        {nameFirst ? (
          <>
            {nameBlock}
            <Text color="rgba(255,255,255,0.9)" center style={{ marginTop: 2 }}>
              {stayId}
            </Text>
          </>
        ) : (
          <>
            {idBlock}
            {nameBlock}
          </>
        )}

        {onViewIdentity ? (
          <PressableScale style={styles.idButton} onPress={onViewIdentity}>
            <Ionicons name="qr-code-outline" size={16} color={colors.white} />
            <Text variant="label" color={colors.white}>
              View My Identity
            </Text>
          </PressableScale>
        ) : null}

        {footer}
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius['2xl'],
    padding: spacing.xl,
    overflow: 'hidden',
  },
  shine: {
    position: 'absolute',
    top: -40,
    left: -40,
    width: 120,
    height: 220,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  idNumber: {
    color: colors.white,
    fontSize: 24,
    lineHeight: 32,
    fontFamily: fontFamily.sansBold,
    letterSpacing: 0.4,
    marginTop: spacing.lg,
  },
  idButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    marginTop: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    minHeight: 48,
  },
});
