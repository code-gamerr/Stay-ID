import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

type SessionPolicy = {
  baseURL: string;
  accessToken: () => string | null | undefined;
  refresh: () => Promise<{ accessToken: string } | null>;
  isPublic: (path: string) => boolean;
  onExpired: (path: string) => void;
};

export function createWebApi(policy: SessionPolicy) {
  const api = axios.create({ baseURL: policy.baseURL, timeout: 15_000, withCredentials: true });

  api.interceptors.request.use((config) => {
    const token = policy.accessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  api.interceptors.response.use(
    (response) => {
      const body = response.data;
      if (body?.success === true && 'data' in body) response.data = body.data;
      return response;
    },
    async (error: AxiosError) => {
      const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
      if (error.response?.status !== 401 || !original || original._retry) throw error;
      const path = typeof window === 'undefined' ? '' : window.location.pathname;
      if (policy.isPublic(path)) throw error;

      original._retry = true;
      const refreshed = await policy.refresh();
      if (!refreshed?.accessToken) {
        policy.onExpired(path);
        throw error;
      }
      original.headers.Authorization = `Bearer ${refreshed.accessToken}`;
      return api(original);
    },
  );
  return api;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;
  const raw = error.response?.data?.message;
  const message = raw && typeof raw === 'object' && 'message' in raw ? raw.message : raw;
  const first = Array.isArray(message) ? message[0] : message;
  return typeof first === 'string' ? first : fallback;
}
