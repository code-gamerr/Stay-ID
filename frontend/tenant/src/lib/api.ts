import { createWebApi } from '../../../shared/web-api';
import { refreshAccessToken } from './auth-session';
import { redirectToLogin } from './app-navigation';
import { useSessionStore } from '../store/session';

export const api = createWebApi({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1',
  accessToken: () => useSessionStore.getState().accessToken,
  refresh: refreshAccessToken,
  isPublic: (path) => path.startsWith('/login') || path.startsWith('/invite'),
  onExpired: () => {
    useSessionStore.getState().clearSession();
    redirectToLogin('/login');
  },
});
export { getApiErrorMessage } from '../../../shared/web-api';
