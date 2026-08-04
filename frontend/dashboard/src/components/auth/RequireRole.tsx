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

  const ownerAllowed =
    role === 'OWNER' && (roles.includes('OWNER') || roles.includes('SUB_OWNER'));
  const adminAllowed = role === 'ADMIN' && roles.includes('ADMIN');
  const allowed =
    roles.length > 0
      ? ownerAllowed || adminAllowed
      : sessionRole === role;

  if (!allowed) {
    if (role === 'ADMIN') {
      return <Navigate to="/console/access" replace state={{ adminRequired: true }} />;
    }
    const fallback = roles.includes('ADMIN')
      ? '/admin'
      : roles.includes('OWNER') || roles.includes('SUB_OWNER')
        ? '/owner'
        : '/login';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
