import axios from 'axios';
import { apiBaseUrl } from './api-base-url';
import { useSessionStore } from '../store/session';

const baseURL = apiBaseUrl();

export type AuthTokens = {
  accessToken: string;
  email?: string;
  roles?: string[];
  ownerId?: string | null;
  pinSet?: boolean;
  isSubOwner?: boolean;
  navAccess?: string[];
};

let refreshInFlight: Promise<AuthTokens | null> | null = null;

/**
 * True when local storage suggests the user has signed in on this device before.
 * Used to skip pointless /auth/refresh calls on the login page for brand-new visitors
 * (matches pre-cookie-auth behaviour when refreshToken lived in memory only).
 */
export function hasPersistedSessionHint(): boolean {
  const { email, roles, ownerPinSet, role } = useSessionStore.getState();
  return Boolean(
    email ||
      ownerPinSet ||
      roles.length > 0 ||
      (role === 'ADMIN' && roles.includes('ADMIN')),
  );
}

async function requestRefresh(): Promise<AuthTokens | null> {
  try {
    const { data, status } = await axios.post(
      `${baseURL}/auth/refresh`,
      {},
      {
        timeout: 15_000,
        withCredentials: true,
        validateStatus: (code) => code === 200 || code === 401,
      },
    );
    if (status === 401) return null;
    const payload = (data?.data ?? data) as AuthTokens;
    if (!payload.accessToken) return null;
    const state = useSessionStore.getState();
    state.patchAccessToken(payload.accessToken);
    if (payload.pinSet !== undefined) {
      state.setOwnerPinSet(payload.pinSet);
    }
    if (payload.isSubOwner !== undefined || payload.navAccess || payload.roles) {
      state.setSession({
        accessToken: payload.accessToken,
        role: state.role,
        roles: payload.roles ?? state.roles,
        email: payload.email ?? state.email,
        ownerId: payload.ownerId ?? state.ownerId,
        ownerPinSet: payload.pinSet ?? state.ownerPinSet,
        isSubOwner: payload.isSubOwner ?? state.isSubOwner,
        navAccess: payload.navAccess ?? state.navAccess,
      });
    }
    return payload;
  } catch {
    return null;
  }
}

/** Cookie-based silent refresh. Deduped so React StrictMode only fires one request. */
export async function refreshAccessToken(): Promise<AuthTokens | null> {
  if (!refreshInFlight) {
    refreshInFlight = requestRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function ensureAccessToken(): Promise<boolean> {
  const { accessToken } = useSessionStore.getState();
  if (accessToken) return true;
  const refreshed = await refreshAccessToken();
  return Boolean(refreshed?.accessToken);
}
