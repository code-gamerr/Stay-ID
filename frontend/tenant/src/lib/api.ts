import axios, { type InternalAxiosRequestConfig } from 'axios';
import { refreshAccessToken } from './auth-session';
import { redirectToLogin } from './app-navigation';
import { useSessionStore } from '../store/session';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1',
  timeout: 15_000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = useSessionStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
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
    if (error.response?.status === 401 && original && !original._retry) {
      const path = typeof window !== 'undefined' ? window.location.pathname : '';
      if (!path.startsWith('/login') && !path.startsWith('/invite')) {
        original._retry = true;
        const refreshed = await refreshAccessToken();
        if (refreshed?.accessToken) {
          original.headers.Authorization = `Bearer ${refreshed.accessToken}`;
          return api(original);
        }
      }
      if (!path.startsWith('/login') && !path.startsWith('/invite')) {
        useSessionStore.getState().clearSession();
        redirectToLogin('/login');
      }
    }
    return Promise.reject(error);
  },
);

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: unknown };
    const msg = data?.message;
    if (Array.isArray(msg)) return typeof msg[0] === 'string' ? msg[0] : fallback;
    if (typeof msg === 'string') return msg;
    if (msg && typeof msg === 'object' && 'message' in msg) {
      const nested = (msg as { message?: string | string[] }).message;
      if (Array.isArray(nested)) return nested[0] ?? fallback;
      if (typeof nested === 'string') return nested;
    }
  }
  return fallback;
}
