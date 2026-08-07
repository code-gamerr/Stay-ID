import axios from 'axios';

/** Extract a user-facing message from nexStayIn API error responses. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;
  const raw = error.response?.data?.message;
  if (typeof raw === 'string') return raw;
  if (raw && typeof raw === 'object' && 'message' in raw) {
    const inner = (raw as { message?: string | string[] }).message;
    if (Array.isArray(inner)) return inner[0] ?? fallback;
    if (typeof inner === 'string') return inner;
  }
  return fallback;
}
