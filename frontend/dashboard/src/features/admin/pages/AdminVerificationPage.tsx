import { PageHeader } from '../../../components/layout/PageHeader';
import { EmptyState } from '../../../components/ui/EmptyState';

export function AdminVerificationPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="User verification"
        description="Review pending identity verifications."
      />
      <EmptyState
        title="No verification queue"
        description="Verification items will appear when a list endpoint is connected to identity records."
      />
    </div>
  );
}
