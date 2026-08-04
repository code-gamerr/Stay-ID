import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { createTenantMaintenance, fetchTenantMaintenance } from '../../api/queries';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { getApiErrorMessage } from '../../lib/api';

export function TenantMaintenancePage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string>();

  const list = useQuery({ queryKey: ['tenant-maintenance'], queryFn: fetchTenantMaintenance });

  const create = useMutation({
    mutationFn: () => createTenantMaintenance({ title, description }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setError(undefined);
      void queryClient.invalidateQueries({ queryKey: ['tenant-maintenance'] });
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Could not submit request.')),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-ink">Maintenance</h1>
        <p className="text-sm text-ink-muted">Request repairs for your room or PG.</p>
      </div>

      <Card className="space-y-3">
        <p className="text-xs font-bold uppercase text-ink-muted">New request</p>
        <input
          className="w-full rounded-xl border border-line px-3 py-2 text-sm"
          placeholder="Title (e.g. AC not cooling)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="min-h-24 w-full rounded-xl border border-line px-3 py-2 text-sm"
          placeholder="Describe the issue…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button
          className="w-full"
          disabled={create.isPending || title.length < 3 || description.length < 10}
          onClick={() => create.mutate()}
        >
          Submit request
        </Button>
        {error ? <p className="text-sm text-rust">{error}</p> : null}
      </Card>

      <Card>
        <p className="text-xs font-bold uppercase text-ink-muted">Your requests</p>
        <ul className="mt-3 space-y-3">
          {(list.data ?? []).map((item) => (
            <li key={item.request_id} className="border-t border-line pt-3 first:border-0 first:pt-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ink">{item.title}</p>
                  <p className="text-xs text-ink-muted">{item.property_name}</p>
                  <p className="mt-1 text-sm text-ink-muted">{item.description}</p>
                </div>
                <span className="shrink-0 rounded-full bg-paper px-2 py-0.5 text-[10px] font-bold uppercase text-ink-muted">
                  {item.status}
                </span>
              </div>
            </li>
          ))}
          {!list.data?.length && !list.isLoading ? (
            <li className="text-sm text-ink-muted">No maintenance requests yet.</li>
          ) : null}
        </ul>
      </Card>
    </div>
  );
}
