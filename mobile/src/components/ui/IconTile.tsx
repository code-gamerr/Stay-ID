import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';

type Props = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color?: string;
  background?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function IconTile({ icon, color, background, size = 44, style }: Props) {
  const colors = useThemeColors();
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: radius.md,
          backgroundColor: background ?? colors.brandSoft,
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={size * 0.5} color={color ?? colors.brand} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
