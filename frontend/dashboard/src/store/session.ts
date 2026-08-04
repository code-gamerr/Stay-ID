import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type SessionRole = 'OWNER' | 'ADMIN';

type SessionState = {
  accessToken?: string;
  role: SessionRole;
  roles: string[];
  email?: string;
  ownerId?: string | null;
  ownerFullName?: string;
  ownerBusinessName?: string;
  ownerPinSet: boolean;
  isSubOwner: boolean;
  navAccess: string[];
  selectedPropertyId?: string | null;
  rememberProperty: boolean;
  setSession: (data: {
    accessToken: string;
    role: SessionRole;
    roles?: string[];
    email?: string;
    ownerId?: string | null;
    ownerFullName?: string;
    ownerBusinessName?: string;
    ownerPinSet?: boolean;
    isSubOwner?: boolean;
    navAccess?: string[];
    selectedPropertyId?: string | null;
    rememberProperty?: boolean;
  }) => void;
  setSelectedProperty: (propertyId: string | null, remember?: boolean) => void;
  patchAccessToken: (accessToken: string) => void;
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
      isSubOwner: false,
      navAccess: [],
      selectedPropertyId: null,
      rememberProperty: false,
      setSession: ({
        accessToken,
        role,
        roles = [],
        email,
        ownerId,
        ownerFullName,
        ownerBusinessName,
        ownerPinSet = false,
        isSubOwner = false,
        navAccess = [],
        selectedPropertyId,
        rememberProperty = false,
      }) =>
        set({
          accessToken,
          role,
          roles,
          email,
          ownerId,
          ownerFullName,
          ownerBusinessName,
          ownerPinSet,
          isSubOwner,
          navAccess,
          ...(selectedPropertyId !== undefined ? { selectedPropertyId } : {}),
          rememberProperty,
        }),
      setSelectedProperty: (propertyId, remember = true) =>
        set({ selectedPropertyId: propertyId, rememberProperty: remember }),
      patchAccessToken: (accessToken) => set({ accessToken }),
      setOwnerPinSet: (ownerPinSet) => set({ ownerPinSet }),
      setRole: (role) => set({ role }),
      clearSession: () =>
        set({
          accessToken: undefined,
          email: undefined,
          ownerId: undefined,
          ownerFullName: undefined,
          ownerBusinessName: undefined,
          roles: [],
          ownerPinSet: false,
          isSubOwner: false,
          navAccess: [],
          selectedPropertyId: null,
          rememberProperty: false,
        }),
      isAuthenticated: () => Boolean(get().accessToken),
      canAccessAdmin: () => get().roles.includes('ADMIN'),
      canAccessOwner: () =>
        get().roles.includes('OWNER') || get().roles.includes('SUB_OWNER'),
    }),
    {
      name: 'stayid-session',
      partialize: (state) => ({
        role: state.role,
        roles: state.roles,
        email: state.email,
        ownerId: state.ownerId,
        ownerFullName: state.ownerFullName,
        ownerBusinessName: state.ownerBusinessName,
        ownerPinSet: state.ownerPinSet,
        isSubOwner: state.isSubOwner,
        navAccess: state.navAccess,
        selectedPropertyId: state.selectedPropertyId,
        rememberProperty: state.rememberProperty,
      }),
    },
  ),
);
