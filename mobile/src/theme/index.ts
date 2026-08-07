/** nexStayIn mobile design tokens — aligned with dashboard teal. */
export const colors = {
  brand: '#0D9488',
  brandDark: '#0F766E',
  brandSoft: '#F0FDFA',
  brandSofter: '#F7FFFD',
  gradientStart: '#0D9488',
  gradientEnd: '#14B8A6',

  bg: '#F6F7F9',
  card: '#FFFFFF',
  surfaceRaised: '#EEF0F3',

  ink: '#0F172A',
  inkMuted: '#64748B',
  inkFaint: '#94A3B8',

  line: '#E2E8F0',
  lineSoft: '#EEF2F6',

  success: '#059669',
  successSoft: '#ECFDF5',
  warn: '#EA580C',
  warnSoft: '#FFF7ED',
  danger: '#E11D48',
  dangerSoft: '#FFF1F2',
  info: '#2563EB',
  infoSoft: '#EFF6FF',

  white: '#FFFFFF',
  overlay: 'rgba(15, 23, 42, 0.45)',
  notificationDot: '#EF4444',
  qrBg: '#F8FAFC',
} as const;

export const gradients = {
  brand: [colors.gradientStart, colors.gradientEnd] as [string, string],
  brandDiagonal: ['#0F766E', '#0D9488', '#14B8A6'] as [string, string, string],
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
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  soft: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  float: {
    shadowColor: '#0F172A',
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

/** Soft teal atmosphere for auth / hero surfaces */
export const mesh = {
  light: ['rgba(13,148,136,0.14)', 'rgba(13,148,136,0.06)', 'rgba(246,247,249,0)'] as const,
  dark: ['rgba(45,212,191,0.16)', 'rgba(45,212,191,0.06)', 'rgba(15,23,24,0)'] as const,
  auth: ['#0F766E', '#0D9488', '#14B8A6'] as const,
  authDark: ['#122022', '#152526', '#0E1819'] as const,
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
