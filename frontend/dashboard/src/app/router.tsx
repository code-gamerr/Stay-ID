import { Navigate, createBrowserRouter } from 'react-router-dom';
import { AdminLoginPage } from '../features/auth/AdminLoginPage';
import { LoginPage } from '../features/auth/LoginPage';
import { LandingPage } from '../features/marketing/LandingPage';
import { PrivacyPage, TermsPage } from '../features/marketing/LegalPages';
import { CredentialsPage } from '../features/signup/CredentialsPage';
import { OwnerSignupPage } from '../features/signup/OwnerSignupPage';
import { useSessionStore } from '../store/session';
import { adminRoutes } from '../routes/admin.routes';
import { ownerRoutes } from '../routes/owner.routes';
import { AppShell } from './AppShell';

function DashboardRedirect() {
  const { accessToken, role, roles } = useSessionStore();
  if (!accessToken) return <Navigate to="/login" replace />;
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
      { path: 'privacy', element: <PrivacyPage /> },
      { path: 'terms', element: <TermsPage /> },
      { path: 'app', element: <DashboardRedirect /> },
      ...(import.meta.env.DEV ? [{
        path: 'dashboard-preview',
        lazy: () => import('../features/owner/pages/DashboardPreview'),
      }] : []),
      ownerRoutes,
      adminRoutes,
      { path: '*', element: <Navigate to="/" /> },
    ],
  },
]);
