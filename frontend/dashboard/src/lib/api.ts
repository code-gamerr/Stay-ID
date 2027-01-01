import { createWebApi } from '../../../shared/web-api';
import { apiBaseUrl } from './api-base-url';
import { refreshAccessToken } from './auth-session';
import { redirectToLogin } from './app-navigation';
import { useSessionStore } from '../store/session';

export const api = createWebApi({
  baseURL: apiBaseUrl(),
  accessToken: () => useSessionStore.getState().accessToken,
  refresh: refreshAccessToken,
  isPublic: (path) => path === '/' || path.startsWith('/login') || path.startsWith('/console/access') || path.startsWith('/signup'),
  onExpired: (path) => {
    useSessionStore.getState().clearSession();
    redirectToLogin(path.startsWith('/admin') ? '/console/access' : '/login');
  },
});
