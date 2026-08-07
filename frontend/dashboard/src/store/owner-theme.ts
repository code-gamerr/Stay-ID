import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type OwnerTheme = 'light' | 'dark';

type OwnerThemeState = {
  theme: OwnerTheme;
  setTheme: (theme: OwnerTheme) => void;
  toggleTheme: () => void;
};

export const useOwnerThemeStore = create<OwnerThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
    }),
    { name: 'nexstayin-owner-theme' },
  ),
);
