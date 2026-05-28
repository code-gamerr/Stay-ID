import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';

export function AdminRiskMonitoringPage() {
  return (
    <>
      <PageHeader title="Risk monitoring" description="Platform-wide risk signals and escalations." />
      <Card>
        <p className="text-sm text-ink/65">Aggregates `threat.v_fraud_summary` with reputation drift alerts.</p>
      </Card>
    </>
  );
}
