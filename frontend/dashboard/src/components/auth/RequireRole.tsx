import { Navigate } from 'react-router-dom';
import { useSessionStore } from '../../store/session';

export function RequireRole({
  role,
  children,
}: {
  role: 'OWNER' | 'ADMIN';
  children: React.ReactNode;
}) {
  const roles = useSessionStore((s) => s.roles);
  const sessionRole = useSessionStore((s) => s.role);

  const allowed = roles.length > 0 ? roles.includes(role) : sessionRole === role;

  if (!allowed) {
    const fallback = roles.includes('ADMIN') ? '/admin' : roles.includes('OWNER') ? '/owner' : '/login';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
