import axios from 'axios';
import { API_BASE_URL } from './config';
import { readRefreshToken, saveRefreshToken } from './refresh-token';
import { useSessionStore } from '../store/session';

export type RefreshPayload = {
  accessToken: string;
  refreshToken?: string;
  pinSet?: boolean;
  fullName?: string;
  phone?: string;
  email?: string | null;
  identityUserId?: string | null;
  ownerId?: string | null;
  roles?: string[];
  primaryRole?: string;
  businessName?: string | null;
  isSubOwner?: boolean;
  navAccess?: string[];
};

/**
 * Refreshes the access token using the body refresh token (mobile) with cookie fallback.
 */
async function requestRefresh(): Promise<RefreshPayload | null> {
  try {
    const refreshToken = await readRefreshToken();
    const { data } = await axios.post(
      `${API_BASE_URL}/auth/refresh`,
      refreshToken ? { refreshToken } : {},
      { headers: { 'X-Client': 'mobile' } },
    );
    const payload = (data?.data ?? data) as RefreshPayload;
    if (!payload?.accessToken) return null;

    if (payload.refreshToken) {
      await saveRefreshToken(payload.refreshToken);
    }

    const state = useSessionStore.getState();
    if (state.role === 'OWNER') {
      state.setOwnerSession({
        accessToken: payload.accessToken,
        email: payload.email ?? state.email,
        roles: payload.roles ?? state.roles,
        ownerId: payload.ownerId ?? state.ownerId,
        ownerFullName: payload.fullName ?? state.ownerFullName,
        ownerBusinessName: payload.businessName ?? state.ownerBusinessName,
        ownerPinSet: payload.pinSet ?? state.ownerPinSet,
        isSubOwner: payload.isSubOwner ?? state.isSubOwner,
        navAccess: payload.navAccess ?? state.navAccess,
        refreshToken: payload.refreshToken,
      });
    } else {
      state.setSession({
        accessToken: payload.accessToken,
        phone: payload.phone ?? state.phone,
        fullName: payload.fullName ?? state.fullName,
        identityUserId: payload.identityUserId ?? state.identityUserId,
        pinSet: payload.pinSet ?? state.pinSet,
        refreshToken: payload.refreshToken,
      });
    }
    return payload;
  } catch {
    return null;
  }
}

let refreshInFlight: ReturnType<typeof requestRefresh> | undefined;

// Concurrent 401 responses must reuse the same refresh token exchange.
export function refreshAccessToken() {
  return (refreshInFlight ??= requestRefresh().finally(() => {
    refreshInFlight = undefined;
  }));
}
