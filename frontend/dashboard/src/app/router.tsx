import { Navigate, createBrowserRouter } from 'react-router-dom';
import { AdminLoginPage } from '../features/auth/AdminLoginPage';
import { LoginPage } from '../features/auth/LoginPage';
import { LandingPage } from '../features/marketing/LandingPage';
import { CredentialsPage } from '../features/signup/CredentialsPage';
import { OwnerSignupPage } from '../features/signup/OwnerSignupPage';
import { useSessionStore } from '../store/session';
import { adminRoutes } from '../routes/admin.routes';
import { ownerRoutes } from '../routes/owner.routes';
import { AppShell } from './AppShell';

function DashboardRedirect() {
  const { accessToken, refreshToken, role, roles } = useSessionStore();
  if (!accessToken && !refreshToken) return <Navigate to="/login" replace />;
  if (!accessToken && refreshToken) return <Navigate to="/login" replace />;
  if (roles.includes('ADMIN') && role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (roles.includes('OWNER')) return <Navigate to="/owner" replace />;
  if (roles.includes('ADMIN')) return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace />;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'console/access', element: <AdminLoginPage /> },
      { path: 'signup', element: <OwnerSignupPage /> },
      { path: 'signup/credentials/:token', element: <CredentialsPage /> },
      { path: 'app', element: <DashboardRedirect /> },
      ownerRoutes,
      adminRoutes,
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
