import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { DataTable } from '../../../components/ui/DataTable';
import { PropertyContextPicker } from '../../../components/owner/PropertyContextPicker';
import { createMaintenance, fetchMaintenance } from '../../../api/queries';
import { useSessionStore } from '../../../store/session';

export function OwnerMaintenancePage() {
  const propertyId = useSessionStore((s) => s.selectedPropertyId) ?? '';
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const list = useQuery({
    queryKey: ['maintenance', propertyId],
    queryFn: () => fetchMaintenance(propertyId || undefined),
  });
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: () => createMaintenance({ propertyId, title, description }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Maintenance" description="Room and property maintenance requests." />
      <Card className="space-y-3">
        <PropertyContextPicker />
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <Button onClick={() => create.mutate()} disabled={!propertyId || create.isPending}>
          Create request
        </Button>
      </Card>
      <Card>
        <DataTable
          columns={[
            { key: 'title', header: 'Title' },
            { key: 'status', header: 'Status' },
          ]}
          rows={(list.data as Record<string, unknown>[]) ?? []}
          emptyMessage="No maintenance requests"
        />
      </Card>
    </div>
  );
}
