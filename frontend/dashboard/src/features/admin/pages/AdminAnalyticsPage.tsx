import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';

export function AdminAnalyticsPage() {
  return (
    <>
      <PageHeader title="Analytics" description="Fraud trends, trust score drift, occupancy anomalies, lifecycle risk." />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Trust score drift</h2>
          <p className="mt-2 text-sm text-ink/60">Explainable inputs from `identity.user_reputation.explanation`.</p>
        </Card>
        <Card>
          <h2 className="font-semibold">Occupancy anomalies</h2>
          <p className="mt-2 text-sm text-ink/60">From `property.v_property_occupancy_summary`.</p>
        </Card>
      </div>
    </>
  );
}
