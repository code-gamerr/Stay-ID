import { Image, StyleSheet, View } from 'react-native';
import { radius } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { initials } from '../../lib/format';
import { Text } from './Text';

type Props = {
  name?: string | null;
  uri?: string | null;
  size?: number;
};

export function Avatar({ name, uri, size = 48 }: Props) {
  const colors = useThemeColors();
  const dimension = { width: size, height: size, borderRadius: radius.full };
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[styles.image, dimension, { backgroundColor: colors.brandSoft }]}
      />
    );
  }
  return (
    <View style={[styles.fallback, dimension, { backgroundColor: colors.brandSoft }]}>
      <Text weight="bold" color={colors.brand} style={{ fontSize: size * 0.36 }}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {},
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
