import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fontSize, radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { Text } from './Text';

type Props = TextInputProps & {
  label?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  showPasswordToggle?: boolean;
};

export function Input({
  label,
  error,
  leftIcon,
  rightSlot,
  showPasswordToggle,
  secureTextEntry,
  style,
  ...rest
}: Props) {
  const colors = useThemeColors();
  const [revealed, setRevealed] = useState(false);
  const isSecure = Boolean(secureTextEntry) && !(showPasswordToggle && revealed);

  const toggle = showPasswordToggle ? (
    <Pressable
      onPress={() => setRevealed((v) => !v)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
    >
      <Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.inkMuted} />
    </Pressable>
  ) : (
    rightSlot
  );

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="label" color={colors.ink} style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surfaceRaised,
            borderColor: error ? colors.danger : colors.line,
          },
        ]}
      >
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor={colors.inkFaint}
          style={[styles.input, { color: colors.ink }, style]}
          secureTextEntry={isSecure}
          autoCorrect={false}
          {...rest}
        />
        {toggle ? <View style={styles.rightSlot}>{toggle}</View> : null}
      </View>
      {error ? (
        <Text variant="caption" color={colors.danger} style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  label: {
    marginLeft: 2,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    minHeight: 56,
  },
  leftIcon: {
    marginRight: spacing.sm,
  },
  rightSlot: {
    marginLeft: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: fontSize.md,
    paddingVertical: spacing.md,
  },
  error: {
    marginLeft: 2,
  },
});
