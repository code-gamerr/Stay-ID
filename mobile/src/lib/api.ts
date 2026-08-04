import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import { API_BASE_URL } from './config';
import { refreshAccessToken } from './auth-session';
import { useSessionStore } from '../store/session';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20_000,
  headers: {
    'X-Client': 'mobile',
  },
});

api.interceptors.request.use((config) => {
  const token = useSessionStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['X-Client'] = 'mobile';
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
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = original?.url ?? '';
    const isAuthRoute =
      url.includes('/auth/login') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/owner-pin-login') ||
      url.includes('/auth/tenant/otp') ||
      url.includes('/auth/tenant/pin-login');

    if (error.response?.status === 401 && original && !original._retry && !isAuthRoute) {
      original._retry = true;
      const refreshed = await refreshAccessToken();
      if (refreshed?.accessToken) {
        original.headers.Authorization = `Bearer ${refreshed.accessToken}`;
        return api(original);
      }
      useSessionStore.getState().clearSession({ keepPhone: true });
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
