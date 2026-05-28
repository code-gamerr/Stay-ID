import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';

export function AdminPropertyVerificationPage() {
  return (
    <>
      <PageHeader title="Property verification" description="Owner licenses and property compliance review." />
      <Card>
        <p className="text-sm text-ink/65">Backed by `property.licenses`.</p>
      </Card>
    </>
  );
}
