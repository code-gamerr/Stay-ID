import { router } from '../app/router';

/** SPA-safe redirect (preserves history stack unlike window.location.assign). */
export function redirectToLogin(loginPath: string) {
  if (typeof window === 'undefined') return;
  const current = window.location.pathname;
  if (current === loginPath || current.startsWith(`${loginPath}?`)) return;
  void router.navigate(loginPath, { replace: true });
}

export function safeReturnPath(
  from: unknown,
  allowedPrefixes: string[],
  fallback: string,
): string {
  if (typeof from !== 'string' || !from.startsWith('/')) return fallback;
  if (from.startsWith('/login') || from.startsWith('/console/access') || from === '/') {
    return fallback;
  }
  if (!allowedPrefixes.some((prefix) => from.startsWith(prefix))) return fallback;
  return from;
}
