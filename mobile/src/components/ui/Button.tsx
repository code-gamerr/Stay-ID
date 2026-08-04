import { type ReactNode } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { radius, shadow, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { PressableScale } from '../motion';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'lg' | 'sm';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

const HEIGHTS: Record<Size, number> = { sm: 44, md: 52, lg: 56 };

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = true,
  leftIcon,
  rightIcon,
  style,
}: Props) {
  const themeColors = useThemeColors();
  const isDisabled = disabled || loading;
  const height = HEIGHTS[size];

  // Keep label readable when disabled — avoid opacity wash that turns white into muddy green
  const labelColor =
    variant === 'primary' || variant === 'danger'
      ? '#FFFFFF'
      : variant === 'secondary'
        ? themeColors.brand
        : themeColors.inkMuted;

  const inner = (
    <View style={styles.row}>
      {loading ? (
        <ActivityIndicator color={labelColor} size="small" />
      ) : (
        <>
          {leftIcon}
          <Text
            weight="semibold"
            color={labelColor}
            style={{
              fontSize: size === 'lg' ? 16 : 15,
              letterSpacing: 0.08,
              opacity: isDisabled && (variant === 'primary' || variant === 'danger') ? 0.92 : 1,
            }}
          >
            {title}
          </Text>
          {rightIcon}
        </>
      )}
    </View>
  );

  if (variant === 'primary') {
    return (
      <PressableScale
        onPress={onPress}
        disabled={isDisabled}
        scaleTo={0.98}
        style={[
          styles.base,
          shadow.brand,
          {
            height,
            backgroundColor: isDisabled ? themeColors.brandDark : themeColors.brand,
            opacity: isDisabled ? 0.72 : 1,
          },
          fullWidth && styles.fullWidth,
          style,
        ]}
      >
        {inner}
      </PressableScale>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      scaleTo={0.98}
      style={[
        styles.base,
        { height },
        variant === 'secondary' && {
          backgroundColor: themeColors.card,
          borderWidth: 1.5,
          borderColor: themeColors.brand,
        },
        variant === 'ghost' && styles.ghost,
        variant === 'danger' && { backgroundColor: themeColors.danger },
        fullWidth && styles.fullWidth,
        isDisabled && { opacity: 0.55 },
        style,
      ]}
    >
      {inner}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  fullWidth: {
    width: '100%',
  },
  ghost: {
    backgroundColor: 'transparent',
  },
});
