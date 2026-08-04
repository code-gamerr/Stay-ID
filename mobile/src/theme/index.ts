/** StayID mobile design tokens — forest green tenant kit (Airbnb/Wallet-grade). */
export const colors = {
  brand: '#0F5C4D',
  brandDark: '#0C4C3F',
  brandSoft: '#E6F2EF',
  brandSofter: '#F0F7F5',
  gradientStart: '#0F5C4D',
  gradientEnd: '#147A66',

  bg: '#F6F7F9',
  card: '#FFFFFF',
  surfaceRaised: '#EEF0F3',

  ink: '#111827',
  inkMuted: '#6B7280',
  inkFaint: '#9CA3AF',

  line: '#E5E7EB',
  lineSoft: '#ECECEC',

  success: '#1E8E5A',
  successSoft: '#E8F6EF',
  warn: '#F59E0B',
  warnSoft: '#FEF6E7',
  danger: '#D64545',
  dangerSoft: '#FBECEC',
  info: '#2563EB',
  infoSoft: '#EAF1FE',

  white: '#FFFFFF',
  overlay: 'rgba(17, 24, 39, 0.45)',
  notificationDot: '#EF4444',
  qrBg: '#F9FAFB',
} as const;

export const gradients = {
  brand: [colors.gradientStart, colors.gradientEnd] as [string, string],
  brandDiagonal: ['#0F5C4D', '#12705E', '#168A74'] as [string, string, string],
};

/** 8dp grid (+ 4dp micro) */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 28,
  sheet: 28,
  dialog: 24,
  image: 18,
  full: 999,
} as const;

export const fontFamily = {
  sans: 'DMSans_400Regular',
  sansMedium: 'DMSans_500Medium',
  sansSemiBold: 'DMSans_600SemiBold',
  sansBold: 'DMSans_700Bold',
  display: 'PlusJakartaSans_700Bold',
  displayExtraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const fontSize = {
  xs: 11,
  sm: 12,
  caption: 12,
  label: 13,
  base: 14,
  body: 15,
  md: 16,
  lg: 18,
  xl: 22,
  '2xl': 24,
  '3xl': 30,
  '4xl': 34,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
} as const;

export const shadow = {
  card: {
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  soft: {
    shadowColor: '#111827',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  float: {
    shadowColor: '#111827',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  brand: {
    shadowColor: colors.brand,
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
} as const;

/** Soft green atmosphere for auth / hero surfaces — no neon blobs */
export const mesh = {
  light: ['rgba(15,92,77,0.14)', 'rgba(15,92,77,0.06)', 'rgba(246,247,249,0)'] as const,
  dark: ['rgba(42,155,130,0.18)', 'rgba(42,155,130,0.08)', 'rgba(18,20,22,0)'] as const,
  auth: ['#0F5C4D', '#12705E', '#168A74'] as const,
  authDark: ['#0A3D34', '#0F5C4D', '#12705E'] as const,
};

export const theme = {
  colors,
  gradients,
  mesh,
  spacing,
  radius,
  fontSize,
  fontWeight,
  fontFamily,
  shadow,
};
export type Theme = typeof theme;
