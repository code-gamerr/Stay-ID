import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { DataTable } from '../../../components/ui/DataTable';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchAuditLogs } from '../../../api/queries';

export function AdminAuditLogsPage() {
  const { data = [], isLoading, isError } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: fetchAuditLogs,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Audit logs" description="Platform-wide action audit trail." />
      {isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {isError && <EmptyState title="Could not load audit logs" />}
      <Card>
        <DataTable
          columns={[
            { key: 'action', header: 'Action' },
            { key: 'resourceType', header: 'Resource' },
            { key: 'resourceId', header: 'ID', render: (r) => String(r.resourceId ?? '—') },
            {
              key: 'createdAt',
              header: 'When',
              render: (r) => new Date(String(r.createdAt)).toLocaleString('en-IN'),
            },
          ]}
          rows={data as Record<string, unknown>[]}
          emptyMessage="No audit entries yet"
        />
      </Card>
    </div>
  );
}
