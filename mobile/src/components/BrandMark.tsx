import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { fontFamily, gradients, shadow } from '../theme';
import { useThemeColors } from '../theme/ThemeProvider';
import { Text } from './ui';

type Props = {
  size?: number;
  showWordmark?: boolean;
};

/** StayID logo lockup: teal gradient tile + Stay/ID wordmark. */
export function BrandMark({ size = 44, showWordmark = true }: Props) {
  const colors = useThemeColors();

  return (
    <View style={styles.row}>
      <LinearGradient
        colors={gradients.brand}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.tile,
          { width: size, height: size, borderRadius: size * 0.32 },
          shadow.soft,
        ]}
      >
        <Ionicons name="shield-checkmark" size={size * 0.52} color="#FFFFFF" />
      </LinearGradient>
      {showWordmark ? (
        <Text
          style={{
            fontSize: size * 0.5,
            fontFamily: fontFamily.displayExtraBold,
            letterSpacing: -0.5,
          }}
        >
          <Text
            style={{
              color: colors.ink,
              fontSize: size * 0.5,
              fontFamily: fontFamily.displayExtraBold,
            }}
          >
            Stay
          </Text>
          <Text
            style={{
              color: colors.brand,
              fontSize: size * 0.5,
              fontFamily: fontFamily.displayExtraBold,
            }}
          >
            ID
          </Text>
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
