import axios from 'axios';
import { useSessionStore } from '../store/session';

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

async function requestRefresh() {
  try {
    const { data } = await axios.post(`${baseURL}/auth/refresh`, {}, { withCredentials: true });
    const payload = (data?.data ?? data) as {
      accessToken: string;
      pinSet?: boolean;
      fullName?: string;
      phone?: string;
      identityUserId?: string | null;
    };
    if (!payload.accessToken) return null;
    const state = useSessionStore.getState();
    state.patchAccessToken(payload.accessToken);
    state.setSession({
      accessToken: payload.accessToken,
      phone: payload.phone ?? state.phone,
      fullName: payload.fullName ?? state.fullName,
      identityUserId: payload.identityUserId ?? state.identityUserId,
      pinSet: payload.pinSet ?? state.pinSet,
    });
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
