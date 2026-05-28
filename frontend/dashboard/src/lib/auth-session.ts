import axios from 'axios';
import { useSessionStore } from '../store/session';

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  email?: string;
  roles?: string[];
  ownerId?: string | null;
  pinSet?: boolean;
};

export async function refreshAccessToken(): Promise<AuthTokens | null> {
  const { refreshToken } = useSessionStore.getState();
  if (!refreshToken) return null;
  try {
    const { data } = await axios.post(
      `${baseURL}/auth/refresh`,
      { refreshToken },
      { timeout: 15_000 },
    );
    const payload = (data?.data ?? data) as AuthTokens;
    if (!payload.accessToken || !payload.refreshToken) return null;
    useSessionStore.getState().patchTokens(payload.accessToken, payload.refreshToken);
    if (payload.pinSet !== undefined) {
      useSessionStore.getState().setOwnerPinSet(payload.pinSet);
    }
    return payload;
  } catch {
    return null;
  }
}

export async function ensureAccessToken(): Promise<boolean> {
  const { accessToken } = useSessionStore.getState();
  if (accessToken) return true;
  const refreshed = await refreshAccessToken();
  return Boolean(refreshed?.accessToken);
}
