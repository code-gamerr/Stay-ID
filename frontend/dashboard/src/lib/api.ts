import axios, { type InternalAxiosRequestConfig } from 'axios';
import { refreshAccessToken } from './auth-session';
import { useSessionStore } from '../store/session';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1',
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  const token = useSessionStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const body = response.data as { success?: boolean; data?: unknown };
    if (body && body.success === true && 'data' in body) {
      response.data = body.data;
    }
    return response;
  },
  async (error) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;

    if (status === 401 && original && !original._retry) {
      const path = typeof window !== 'undefined' ? window.location.pathname : '';
      const isAuthRoute =
        path.startsWith('/login') ||
        path.startsWith('/console/access') ||
        path.startsWith('/signup') ||
        path === '/';

      if (!isAuthRoute && useSessionStore.getState().refreshToken) {
        original._retry = true;
        const refreshed = await refreshAccessToken();
        if (refreshed?.accessToken) {
          original.headers.Authorization = `Bearer ${refreshed.accessToken}`;
          return api(original);
        }
      }

      const isPublic =
        path === '/' ||
        path.startsWith('/login') ||
        path.startsWith('/signup') ||
        path.startsWith('/console/access');

      if (!isPublic) {
        useSessionStore.getState().clearSession();
        const loginPath = path.startsWith('/admin') ? '/console/access' : '/login';
        window.location.assign(loginPath);
      }
    }
    return Promise.reject(error);
  },
);
