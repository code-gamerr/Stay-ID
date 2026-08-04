import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { fontFamily, fontSize, fontWeight } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';

type Variant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'title'
  | 'body'
  | 'bodyMuted'
  | 'label'
  | 'caption'
  | 'captionMuted'
  | 'overline';

type Props = TextProps & {
  variant?: Variant;
  color?: string;
  weight?: keyof typeof fontWeight;
  center?: boolean;
};

const VARIANT_BASE: Record<Variant, Omit<TextStyle, 'color'>> = {
  display: {
    fontSize: fontSize['4xl'],
    lineHeight: 40,
    fontFamily: fontFamily.displayExtraBold,
    letterSpacing: -0.34,
  },
  h1: {
    fontSize: fontSize['3xl'],
    lineHeight: 36,
    fontFamily: fontFamily.displayExtraBold,
    letterSpacing: -0.3,
  },
  h2: {
    fontSize: fontSize['2xl'],
    lineHeight: 30,
    fontFamily: fontFamily.display,
    letterSpacing: -0.2,
  },
  title: {
    fontSize: fontSize.xl,
    lineHeight: 28,
    fontFamily: fontFamily.sansSemiBold,
  },
  body: {
    fontSize: fontSize.body,
    lineHeight: 22,
    fontFamily: fontFamily.sans,
  },
  bodyMuted: {
    fontSize: fontSize.body,
    lineHeight: 22,
    fontFamily: fontFamily.sans,
  },
  label: {
    fontSize: fontSize.base,
    lineHeight: 20,
    fontFamily: fontFamily.sansSemiBold,
    letterSpacing: 0.04,
  },
  caption: {
    fontSize: fontSize.caption,
    lineHeight: 16,
    fontFamily: fontFamily.sansMedium,
  },
  captionMuted: {
    fontSize: fontSize.xs,
    lineHeight: 14,
    fontFamily: fontFamily.sans,
  },
  overline: {
    fontSize: fontSize.xs,
    lineHeight: 14,
    fontFamily: fontFamily.sansSemiBold,
    letterSpacing: 0.2,
  },
};

const WEIGHT_TO_FAMILY: Record<keyof typeof fontWeight, string> = {
  regular: fontFamily.sans,
  medium: fontFamily.sansMedium,
  semibold: fontFamily.sansSemiBold,
  bold: fontFamily.sansBold,
  extrabold: fontFamily.displayExtraBold,
};

export function Text({ variant = 'body', color, weight, center, style, ...rest }: Props) {
  const themeColors = useThemeColors();
  const inkForVariant =
    variant === 'bodyMuted' || variant === 'caption' || variant === 'overline'
      ? themeColors.inkMuted
      : variant === 'captionMuted'
        ? themeColors.inkFaint
        : themeColors.ink;

  return (
    <RNText
      style={[
        VARIANT_BASE[variant],
        { color: inkForVariant },
        weight ? { fontFamily: WEIGHT_TO_FAMILY[weight], fontWeight: undefined } : null,
        color ? { color } : null,
        center ? { textAlign: 'center' } : null,
        style,
      ]}
      {...rest}
    />
  );
}
