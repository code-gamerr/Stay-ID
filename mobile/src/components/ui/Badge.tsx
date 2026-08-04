import { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { Text } from './Text';

type Tone = 'brand' | 'success' | 'warn' | 'danger' | 'neutral' | 'info';

type Props = {
  label: string;
  tone?: Tone;
  leftIcon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Badge({ label, tone = 'neutral', leftIcon, style }: Props) {
  const colors = useThemeColors();
  const tones: Record<Tone, { bg: string; fg: string }> = {
    brand: { bg: colors.brandSoft, fg: colors.brand },
    success: { bg: colors.successSoft, fg: colors.success },
    warn: { bg: colors.warnSoft, fg: colors.warn },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    neutral: { bg: colors.lineSoft, fg: colors.inkMuted },
    info: { bg: colors.infoSoft, fg: colors.info },
  };
  const c = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }, style]}>
      {leftIcon}
      <Text variant="caption" weight="bold" color={c.fg}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
});
