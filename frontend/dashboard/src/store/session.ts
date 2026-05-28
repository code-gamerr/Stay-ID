import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type SessionRole = 'OWNER' | 'ADMIN';

type SessionState = {
  accessToken?: string;
  refreshToken?: string;
  role: SessionRole;
  roles: string[];
  email?: string;
  ownerId?: string | null;
  ownerPinSet: boolean;
  setSession: (data: {
    accessToken: string;
    refreshToken: string;
    role: SessionRole;
    roles?: string[];
    email?: string;
    ownerId?: string | null;
    ownerPinSet?: boolean;
  }) => void;
  patchTokens: (accessToken: string, refreshToken: string) => void;
  setOwnerPinSet: (value: boolean) => void;
  setRole: (role: SessionRole) => void;
  clearSession: () => void;
  isAuthenticated: () => boolean;
  canAccessAdmin: () => boolean;
  canAccessOwner: () => boolean;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      role: 'OWNER',
      roles: [],
      ownerPinSet: false,
      setSession: ({
        accessToken,
        refreshToken,
        role,
        roles = [],
        email,
        ownerId,
        ownerPinSet = false,
      }) =>
        set({
          accessToken,
          refreshToken,
          role,
          roles,
          email,
          ownerId,
          ownerPinSet,
        }),
      patchTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setOwnerPinSet: (ownerPinSet) => set({ ownerPinSet }),
      setRole: (role) => set({ role }),
      clearSession: () =>
        set({
          accessToken: undefined,
          refreshToken: undefined,
          email: undefined,
          ownerId: undefined,
          roles: [],
          ownerPinSet: false,
        }),
      isAuthenticated: () => Boolean(get().accessToken || get().refreshToken),
      canAccessAdmin: () => get().roles.includes('ADMIN'),
      canAccessOwner: () => get().roles.includes('OWNER'),
    }),
    { name: 'stayid-session' },
  ),
);
