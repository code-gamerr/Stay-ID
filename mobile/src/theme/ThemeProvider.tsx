import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { usePrefsStore } from '../store/prefs';
import { colors as lightColors } from '../theme';

type ColorTokens = { [K in keyof typeof lightColors]: string };

/** Soft dark teal — aligned with owner web dashboard dark theme */
const darkColors: ColorTokens = {
  brand: '#2DD4BF',
  brandDark: '#5EEAD4',
  brandSoft: 'rgba(45, 212, 191, 0.14)',
  brandSofter: '#152420',
  gradientStart: '#2DD4BF',
  gradientEnd: '#14B8A6',
  bg: '#0F1718',
  card: '#162022',
  surfaceRaised: '#1C2A2C',
  ink: '#E7EEF0',
  inkMuted: '#94A3B8',
  inkFaint: '#64748B',
  line: '#2A3A3C',
  lineSoft: '#1E2C2E',
  success: '#34D399',
  successSoft: '#143024',
  warn: '#FB923C',
  warnSoft: '#3A2E14',
  danger: '#FB7185',
  dangerSoft: '#3A1819',
  info: '#60A5FA',
  infoSoft: '#16233F',
  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.55)',
  notificationDot: '#EF4444',
  qrBg: '#1C2A2C',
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
