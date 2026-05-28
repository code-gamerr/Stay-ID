import { api } from './api';
import { useSessionStore } from '../store/session';

/** Revoke refresh token on the server (best effort) and clear local session. */
export async function logoutSession(): Promise<void> {
  const refresh = useSessionStore.getState().refreshToken;
  if (refresh) {
    await api.post('/auth/logout', { refreshToken: refresh }).catch(() => undefined);
  }
  useSessionStore.getState().clearSession();
}
