import { Outlet, useLocation } from 'react-router-dom';

/** Public routes: plain scroll shell. Dashboard shells provide their own layout. */
export function AppShell() {
  const location = useLocation();

  const isDashboard =
    location.pathname === '/dashboard-preview' ||
    location.pathname.startsWith('/owner') ||
    location.pathname.startsWith('/admin');

  if (isDashboard) {
    return <Outlet />;
  }

  return (
    <div className="scroll-container h-screen max-w-full overflow-y-auto overflow-x-clip">
      <Outlet />
    </div>
  );
}
