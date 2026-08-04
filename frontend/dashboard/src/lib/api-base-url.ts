/** API base used by axios and fetch helpers. Production same-origin deploy uses /api/v1. */
export function apiBaseUrl(): string {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  return import.meta.env.PROD ? '/api/v1' : 'http://localhost:3000/api/v1';
}
