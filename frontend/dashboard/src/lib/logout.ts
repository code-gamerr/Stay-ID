import { api } from './api';
import { useSessionStore } from '../store/session';

/** Revoke refresh token on the server (best effort) and clear local session. */
export async function logoutSession(): Promise<void> {
  await api.post('/auth/logout', {}).catch(() => undefined);
  useSessionStore.getState().clearSession();
}
