import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { usePrefsStore } from '../store/prefs';
import { colors as lightColors } from '../theme';

type ColorTokens = { [K in keyof typeof lightColors]: string };

/** Charcoal dark mode — never pure AMOLED black */
const darkColors: ColorTokens = {
  brand: '#3CB89A',
  brandDark: '#2A9B82',
  brandSoft: '#1A2E29',
  brandSofter: '#152420',
  gradientStart: '#3CB89A',
  gradientEnd: '#2A9B82',
  bg: '#121416',
  card: '#1D1F23',
  surfaceRaised: '#2A2D33',
  ink: '#F8FAFC',
  inkMuted: '#C8CED6',
  inkFaint: '#9AA3AE',
  line: '#3A3F47',
  lineSoft: '#2A2E35',
  success: '#34D399',
  successSoft: '#143024',
  warn: '#FBBF24',
  warnSoft: '#3A2E14',
  danger: '#F07171',
  dangerSoft: '#3A1819',
  info: '#60A5FA',
  infoSoft: '#16233F',
  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.55)',
  notificationDot: '#EF4444',
  qrBg: '#25282D',
};

type ThemeContextValue = {
  dark: boolean;
  colors: ColorTokens;
};

const ThemeContext = createContext<ThemeContextValue>({
  dark: false,
  colors: lightColors,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const darkMode = usePrefsStore((s) => s.darkMode);
  const value = useMemo(
    () => ({ dark: darkMode, colors: darkMode ? darkColors : (lightColors as ColorTokens) }),
    [darkMode],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeColors() {
  return useContext(ThemeContext).colors;
}

export function useIsDark() {
  return useContext(ThemeContext).dark;
}
