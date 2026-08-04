import { Outlet, useLocation } from 'react-router-dom';

/**
 * Public marketing/auth routes use a plain Outlet (no page-transition wrapper).
 * AnimatedPublicOutlet was added during the security refactor and caused blank pages:
 * AnimatePresence left the whole route at opacity 0 after navigation to /login.
 */
export function AppShell() {
  const location = useLocation();

  const isDashboard =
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
