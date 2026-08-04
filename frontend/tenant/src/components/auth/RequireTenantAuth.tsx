import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { refreshAccessToken } from '../../lib/auth-session';
import { useSessionStore } from '../../store/session';

export function RequireTenantAuth({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const accessToken = useSessionStore((s) => s.accessToken);
  const [booting, setBooting] = useState(!accessToken);

  useEffect(() => {
    if (accessToken) {
      setBooting(false);
      return;
    }
    void refreshAccessToken().finally(() => setBooting(false));
  }, [accessToken]);

  if (booting) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-ink-muted">
        Restoring your session…
      </div>
    );
  }

  if (!useSessionStore.getState().accessToken) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
