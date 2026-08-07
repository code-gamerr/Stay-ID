import { Image, StyleSheet, View } from 'react-native';
import { fontFamily } from '../theme';
import { useIsDark, useThemeColors } from '../theme/ThemeProvider';
import { Text } from './ui';

const logoSource = require('../../assets/logo.png');

/** Native logo aspect after transparent crop (~1008×870). */
const LOGO_ASPECT = 1008 / 870;

type Props = {
  size?: number;
  showWordmark?: boolean;
  /** Force the soft light plate (useful on teal/gradient splash surfaces). */
  lightPlate?: boolean;
  wordmarkColor?: string;
  /** Stack logo above wordmark — better for splash / narrow screens. */
  stacked?: boolean;
};

/** Official nexStayIn mark — PNG logo + text wordmark. */
export function BrandMark({
  size = 44,
  showWordmark = true,
  lightPlate,
  wordmarkColor,
  stacked = false,
}: Props) {
  const colors = useThemeColors();
  const dark = useIsDark();
  const usePlate = lightPlate ?? dark;
  const wordColor = wordmarkColor ?? colors.ink;

  /** Wide plate matching logo aspect so the swoosh is never cropped by a square. */
  const plateW = size * (usePlate ? 1.2 : 1);
  const plateH = plateW / LOGO_ASPECT;
  const inset = usePlate ? Math.max(8, Math.round(size * 0.12)) : 0;
  const imageW = plateW - inset * 2;
  const imageH = plateH - inset * 2;

  return (
    <View style={[styles.row, stacked && styles.stacked]}>
      <View
        style={[
          styles.logoWrap,
          {
            width: plateW,
            height: plateH,
            borderRadius: usePlate ? Math.min(plateW, plateH) * 0.22 : 0,
            backgroundColor: usePlate ? '#F4F7FB' : 'transparent',
            padding: inset,
          },
        ]}
      >
        <Image
          source={logoSource}
          style={{ width: imageW, height: imageH }}
          resizeMode="contain"
        />
      </View>
      {showWordmark ? (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={{
            color: wordColor,
            fontSize: stacked ? Math.round(size * 0.34) : Math.round(size * 0.42),
            fontFamily: fontFamily.displayExtraBold,
            letterSpacing: -0.45,
            textAlign: stacked ? 'center' : 'left',
          }}
        >
          nexStayIn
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
    maxWidth: '100%',
  },
  stacked: {
    flexDirection: 'column',
    gap: 14,
  },
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
});
