import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type SessionState = {
  accessToken?: string;
  phone?: string;
  fullName?: string;
  identityUserId?: string | null;
  pinSet: boolean;
  setSession: (data: {
    accessToken: string;
    phone?: string;
    fullName?: string;
    identityUserId?: string | null;
    pinSet?: boolean;
  }) => void;
  patchAccessToken: (accessToken: string) => void;
  clearSession: (options?: { keepPhone?: boolean }) => void;
  isAuthenticated: () => boolean;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      pinSet: false,
      setSession: ({ accessToken, phone, fullName, identityUserId, pinSet = false }) =>
        set({
          accessToken,
          phone,
          fullName,
          identityUserId,
          pinSet,
        }),
      patchAccessToken: (accessToken) => set({ accessToken }),
      clearSession: (options) =>
        set((state) => ({
          accessToken: undefined,
          fullName: options?.keepPhone ? state.fullName : undefined,
          identityUserId: options?.keepPhone ? state.identityUserId : undefined,
          phone: options?.keepPhone ? state.phone : undefined,
          pinSet: options?.keepPhone ? state.pinSet : false,
        })),
      isAuthenticated: () => Boolean(get().accessToken),
    }),
    {
      name: 'stayid-tenant-session',
      partialize: (state) => ({
        phone: state.phone,
        fullName: state.fullName,
        identityUserId: state.identityUserId,
        pinSet: state.pinSet,
      }),
    },
  ),
);
