import { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, shadow, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { FadeInUp, PressableScale } from '../motion';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
  bordered?: boolean;
  animate?: boolean;
  delay?: number;
};

export function Card({
  children,
  style,
  onPress,
  padded = true,
  bordered = false,
  animate = false,
  delay = 0,
}: Props) {
  const colors = useThemeColors();
  const surface = [
    styles.card,
    shadow.card,
    {
      backgroundColor: colors.card,
      borderColor: colors.line,
      borderWidth: bordered ? 1 : 0,
    },
    padded && styles.padded,
  ];

  // Layout styles (width / flex) must sit on the outermost wrapper.
  // Otherwise % widths resolve against a shrink-wrapped FadeInUp and text stacks letter-by-letter.
  const body = animate ? (
    <FadeInUp delay={delay} style={style}>
      <View style={surface}>{children}</View>
    </FadeInUp>
  ) : (
    <View style={[surface, style]}>{children}</View>
  );

  if (onPress) {
    return <PressableScale onPress={onPress}>{body}</PressableScale>;
  }
  return body;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  padded: {
    padding: spacing.xl,
  },
});
