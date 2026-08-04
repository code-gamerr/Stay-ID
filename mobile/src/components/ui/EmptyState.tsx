import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { FadeInUp } from '../motion';
import { Text } from './Text';

type Props = {
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  description?: string;
};

export function EmptyState({ icon = 'file-tray-outline', title, description }: Props) {
  const colors = useThemeColors();
  return (
    <FadeInUp style={styles.wrap}>
      <View style={[styles.iconWrap, { backgroundColor: colors.brandSoft }]}>
        <Ionicons name={icon} size={28} color={colors.brand} />
      </View>
      <Text variant="title" center color={colors.ink}>
        {title}
      </Text>
      {description ? (
        <Text variant="bodyMuted" center color={colors.inkMuted} style={styles.desc}>
          {description}
        </Text>
      ) : null}
    </FadeInUp>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing['3xl'],
    paddingHorizontal: spacing.xl,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  desc: {
    marginTop: spacing.xs,
    maxWidth: 280,
  },
});
