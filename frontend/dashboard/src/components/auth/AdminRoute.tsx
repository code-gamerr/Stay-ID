import { RequireAuth } from './RequireAuth';
import { RequireRole } from './RequireRole';

export function AdminRoute({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <RequireRole role="ADMIN">{children}</RequireRole>
    </RequireAuth>
  );
}
