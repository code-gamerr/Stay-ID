import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { DataTable } from '../../../components/ui/DataTable';
import { fetchTokens, fetchRefunds } from '../../../api/queries';

export function OwnerTokensDepositsPage() {
  const tokens = useQuery({ queryKey: ['tokens'], queryFn: fetchTokens });
  const refunds = useQuery({ queryKey: ['refunds'], queryFn: fetchRefunds });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Tokens & deposits" description="Token amounts and refund requests." />
      <Card>
        <h3 className="mb-3 font-bold text-ink">Token amounts</h3>
        <DataTable
          columns={[
            { key: 'stayId', header: 'Stay' },
            { key: 'amount', header: 'Amount', render: (r) => String(r.amount) },
            { key: 'status', header: 'Status' },
          ]}
          rows={(tokens.data as Record<string, unknown>[]) ?? []}
          emptyMessage="No token records"
        />
      </Card>
      <Card>
        <h3 className="mb-3 font-bold text-ink">Refunds</h3>
        <DataTable
          columns={[
            { key: 'stayId', header: 'Stay' },
            { key: 'amount', header: 'Amount', render: (r) => String(r.amount) },
            { key: 'status', header: 'Status' },
          ]}
          rows={(refunds.data as Record<string, unknown>[]) ?? []}
          emptyMessage="No refunds"
        />
      </Card>
    </div>
  );
}
