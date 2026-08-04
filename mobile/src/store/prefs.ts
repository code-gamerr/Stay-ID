import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type AppLanguage = 'en' | 'hi';

type PrefsState = {
  hasHydrated: boolean;
  darkMode: boolean;
  pushEnabled: boolean;
  biometricEnabled: boolean;
  language: AppLanguage;
  setHasHydrated: (v: boolean) => void;
  setDarkMode: (v: boolean) => void;
  setPushEnabled: (v: boolean) => void;
  setBiometricEnabled: (v: boolean) => void;
  setLanguage: (v: AppLanguage) => void;
};

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      hasHydrated: false,
      darkMode: false,
      pushEnabled: true,
      biometricEnabled: false,
      language: 'en',
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setDarkMode: (darkMode) => set({ darkMode }),
      setPushEnabled: (pushEnabled) => set({ pushEnabled }),
      setBiometricEnabled: (biometricEnabled) => set({ biometricEnabled }),
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'stayid-prefs',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        darkMode: s.darkMode,
        pushEnabled: s.pushEnabled,
        biometricEnabled: s.biometricEnabled,
        language: s.language,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

export const languageLabel: Record<AppLanguage, string> = {
  en: 'English',
  hi: 'हिन्दी',
};
