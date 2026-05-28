import { Outlet, useLocation } from 'react-router-dom';

export function AppShell() {
  const location = useLocation();

  const isDashboard =
    location.pathname.startsWith('/owner') ||
    location.pathname.startsWith('/admin');

  if (isDashboard) {
    return <Outlet />;
  }

  return (
    <div className="h-screen overflow-y-auto">
      <Outlet />
    </div>
  );
}
