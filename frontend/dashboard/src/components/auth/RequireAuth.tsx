import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ensureAccessToken } from '../../lib/auth-session';
import { useSessionStore } from '../../store/session';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const accessToken = useSessionStore((s) => s.accessToken);
  const refreshToken = useSessionStore((s) => s.refreshToken);
  const location = useLocation();
  const [booting, setBooting] = useState(!accessToken && Boolean(refreshToken));

  useEffect(() => {
    if (accessToken) {
      setBooting(false);
      return;
    }
    if (!refreshToken) {
      setBooting(false);
      return;
    }
    void ensureAccessToken().finally(() => setBooting(false));
  }, [accessToken, refreshToken]);

  if (booting) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm font-medium text-ink-muted">
        Restoring your session…
      </div>
    );
  }

  const tokenAfterBoot = useSessionStore((s) => s.accessToken);
  if (!tokenAfterBoot) {
    const loginPath = location.pathname.startsWith('/admin') ? '/console/access' : '/login';
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />;
  }

  return children;
}
