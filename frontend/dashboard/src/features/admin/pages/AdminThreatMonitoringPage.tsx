import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';

export function AdminThreatMonitoringPage() {
  return (
    <>
      <PageHeader title="Threat monitoring" description="Risk events, escalations, and cross-tenant fraud patterns." />
      <Card>
        <p className="text-sm text-ink/65">Feeds from `threat.risk_events` and open `threat.fraud_reports`.</p>
      </Card>
    </>
  );
}
