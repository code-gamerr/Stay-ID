import { PageHeader } from '../../../components/layout/PageHeader';
import { TenantDeviceApprovalsPanel } from '../../../components/owner/TenantDeviceApprovalsPanel';

export function OwnerSecurityPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Security"
        description="Review tenant app sign-in attempts from unrecognized devices."
      />
      <TenantDeviceApprovalsPanel />
    </div>
  );
}
