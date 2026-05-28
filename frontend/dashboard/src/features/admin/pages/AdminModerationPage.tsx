import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';

export function AdminModerationPage() {
  return (
    <>
      <PageHeader title="Moderation" description="Review co-tenant feedback disputes and identity abuse reports." />
      <Card>
        <p className="text-sm text-ink/65">Only verified overlapping co-tenants may submit feedback per stay rules.</p>
      </Card>
    </>
  );
}
