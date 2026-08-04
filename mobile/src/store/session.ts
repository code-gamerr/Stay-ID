import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { clearRefreshToken, saveRefreshToken } from '../lib/refresh-token';

export type AppRole = 'TENANT' | 'OWNER';

type TenantSessionInput = {
  accessToken: string;
  refreshToken?: string;
  phone?: string;
  fullName?: string;
  identityUserId?: string | null;
  pinSet?: boolean;
};

type OwnerSessionInput = {
  accessToken: string;
  refreshToken?: string;
  email?: string | null;
  roles?: string[];
  ownerId?: string | null;
  ownerFullName?: string | null;
  ownerBusinessName?: string | null;
  ownerPinSet?: boolean;
  isSubOwner?: boolean;
  navAccess?: string[];
};

type SessionState = {
  hasHydrated: boolean;
  onboardingDone: boolean;
  role?: AppRole;
  accessToken?: string;

  // Tenant
  phone?: string;
  fullName?: string;
  identityUserId?: string | null;
  pinSet: boolean;

  // Owner
  email?: string;
  roles: string[];
  ownerId?: string | null;
  ownerFullName?: string;
  ownerBusinessName?: string;
  ownerPinSet: boolean;
  isSubOwner: boolean;
  navAccess: string[];

  setSession: (data: TenantSessionInput) => void;
  setOwnerSession: (data: OwnerSessionInput) => void;
  patchAccessToken: (accessToken: string) => void;
  setOnboardingDone: (value: boolean) => void;
  clearSession: (options?: { keepPhone?: boolean }) => void;
  setHasHydrated: (value: boolean) => void;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      hasHydrated: false,
      onboardingDone: false,
      role: undefined,
      pinSet: false,
      roles: [],
      ownerPinSet: false,
      isSubOwner: false,
      navAccess: [],

      setSession: ({ accessToken, refreshToken, phone, fullName, identityUserId, pinSet = false }) => {
        void saveRefreshToken(refreshToken);
        set((state) => ({
          role: 'TENANT',
          accessToken,
          phone: phone ?? state.phone,
          fullName: fullName ?? state.fullName,
          identityUserId: identityUserId ?? state.identityUserId,
          pinSet,
        }));
      },

      setOwnerSession: ({
        accessToken,
        refreshToken,
        email,
        roles = [],
        ownerId,
        ownerFullName,
        ownerBusinessName,
        ownerPinSet = false,
        isSubOwner = false,
        navAccess = [],
      }) => {
        void saveRefreshToken(refreshToken);
        set((state) => ({
          role: 'OWNER',
          accessToken,
          email: email ?? state.email,
          roles,
          ownerId,
          ownerFullName: ownerFullName ?? undefined,
          ownerBusinessName: ownerBusinessName ?? undefined,
          ownerPinSet,
          isSubOwner,
          navAccess,
        }));
      },

      patchAccessToken: (accessToken) => set({ accessToken }),
      setOnboardingDone: (value) => set({ onboardingDone: value }),

      clearSession: (options) => {
        void clearRefreshToken();
        set((state) => ({
          role: undefined,
          accessToken: undefined,
          fullName: options?.keepPhone ? state.fullName : undefined,
          identityUserId: options?.keepPhone ? state.identityUserId : undefined,
          phone: options?.keepPhone ? state.phone : undefined,
          pinSet: options?.keepPhone ? state.pinSet : false,
          roles: [],
          ownerId: undefined,
          ownerFullName: undefined,
          ownerBusinessName: undefined,
          ownerPinSet: false,
          isSubOwner: false,
          navAccess: [],
        }));
      },

      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'stayid-tenant-session',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        onboardingDone: state.onboardingDone,
        role: state.role,
        accessToken: state.accessToken,
        phone: state.phone,
        fullName: state.fullName,
        identityUserId: state.identityUserId,
        pinSet: state.pinSet,
        email: state.email,
        roles: state.roles,
        ownerId: state.ownerId,
        ownerFullName: state.ownerFullName,
        ownerBusinessName: state.ownerBusinessName,
        ownerPinSet: state.ownerPinSet,
        isSubOwner: state.isSubOwner,
        navAccess: state.navAccess,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
