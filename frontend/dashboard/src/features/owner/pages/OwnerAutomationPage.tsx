import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { DataTable } from '../../../components/ui/DataTable';
import { fetchAutomationRules } from '../../../api/queries';

export function OwnerAutomationPage() {
  const rules = useQuery({ queryKey: ['automation-rules'], queryFn: fetchAutomationRules });
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Automation rules" description="Rent reminders and lifecycle notifications." />
      <Card>
        <DataTable
          columns={[
            { key: 'name', header: 'Rule' },
            { key: 'trigger', header: 'Trigger' },
            { key: 'isActive', header: 'Active', render: (r) => (r.isActive ? 'Yes' : 'No') },
          ]}
          rows={(rules.data as Record<string, unknown>[]) ?? []}
          emptyMessage="No rules yet — create via API or upcoming rule builder"
        />
      </Card>
    </div>
  );
}
