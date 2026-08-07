import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  createTenantSupportCase,
  fetchTenantSupportCases,
  type TenantSupportCategory,
} from '../../api/queries';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { getApiErrorMessage } from '../../lib/api';

const CATEGORIES: { value: TenantSupportCategory; label: string }[] = [
  { value: 'GENERAL', label: 'General help' },
  { value: 'REPORT_PG', label: 'Report PG / owner' },
  { value: 'PAYMENT_DISPUTE', label: 'Payment dispute' },
  { value: 'DEPOSIT_DISPUTE', label: 'Deposit dispute' },
  { value: 'APPEAL', label: 'Appeal / fraud flag' },
];

export function TenantSupportPage() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<TenantSupportCategory>('GENERAL');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string>();

  const list = useQuery({ queryKey: ['tenant-support'], queryFn: fetchTenantSupportCases });

  const create = useMutation({
    mutationFn: () => createTenantSupportCase({ category, title, description }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setError(undefined);
      void queryClient.invalidateQueries({ queryKey: ['tenant-support'] });
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Could not submit case.')),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-ink">nexStayIn support</h1>
        <p className="text-sm text-ink-muted">Contact platform support — not your PG owner.</p>
      </div>

      <Card className="space-y-3">
        <p className="text-xs font-bold uppercase text-ink-muted">Open a case</p>
        <select
          className="w-full rounded-xl border border-line px-3 py-2 text-sm"
          value={category}
          onChange={(e) => setCategory(e.target.value as TenantSupportCategory)}
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <input
          className="w-full rounded-xl border border-line px-3 py-2 text-sm"
          placeholder="Subject"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="min-h-24 w-full rounded-xl border border-line px-3 py-2 text-sm"
          placeholder="Explain what happened…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button
          className="w-full"
          disabled={create.isPending || title.length < 3 || description.length < 10}
          onClick={() => create.mutate()}
        >
          Submit to nexStayIn
        </Button>
        {error ? <p className="text-sm text-rust">{error}</p> : null}
      </Card>

      <Card>
        <p className="text-xs font-bold uppercase text-ink-muted">Your cases</p>
        <ul className="mt-3 space-y-3">
          {(list.data ?? []).map((item) => (
            <li key={item.case_id} className="border-t border-line pt-3 first:border-0 first:pt-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ink">{item.title}</p>
                  <p className="text-xs text-ink-muted">{item.category.replace(/_/g, ' ')}</p>
                  <p className="mt-1 text-sm text-ink-muted">{item.description}</p>
                  {item.admin_notes ? (
                    <p className="mt-2 rounded-lg bg-brand-soft/30 px-2 py-1 text-xs text-ink">
                      Admin: {item.admin_notes}
                    </p>
                  ) : null}
                </div>
                <span className="shrink-0 rounded-full bg-paper px-2 py-0.5 text-[10px] font-bold uppercase text-ink-muted">
                  {item.status}
                </span>
              </div>
            </li>
          ))}
          {!list.data?.length && !list.isLoading ? (
            <li className="text-sm text-ink-muted">No support cases yet.</li>
          ) : null}
        </ul>
      </Card>
    </div>
  );
}
