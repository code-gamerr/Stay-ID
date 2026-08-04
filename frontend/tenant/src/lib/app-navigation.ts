import { router } from '../app/router';

export function redirectToLogin(loginPath = '/login') {
  if (typeof window === 'undefined') return;
  const current = window.location.pathname;
  if (current === loginPath || current.startsWith(`${loginPath}?`)) return;
  void router.navigate(loginPath, { replace: true });
}
