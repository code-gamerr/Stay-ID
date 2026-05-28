import { RequireAuth } from './RequireAuth';
import { RequireRole } from './RequireRole';

export function OwnerRoute({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <RequireRole role="OWNER">{children}</RequireRole>
    </RequireAuth>
  );
}
