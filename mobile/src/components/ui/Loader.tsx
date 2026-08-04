import { StyleSheet, View } from 'react-native';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { Pulse } from '../motion';
import { Text } from './Text';

export function Loader({ label }: { label?: string }) {
  const colors = useThemeColors();
  return (
    <View style={styles.wrap}>
      <Pulse style={[styles.dot, { backgroundColor: colors.brand }]} duration={700} min={0.5} max={1} />
      {label ? (
        <Text variant="caption" color={colors.inkMuted} style={{ marginTop: spacing.md }}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
});
