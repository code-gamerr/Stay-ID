import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchAdminSupportCases, updateAdminSupportCase } from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { getApiErrorMessage } from '../../../lib/api-errors';
import { cn } from '../../../lib/cn';

const STATUS_FILTERS = ['', 'OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED'] as const;

export function AdminSupportPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [notesByCase, setNotesByCase] = useState<Record<string, string>>({});

  const cases = useQuery({
    queryKey: ['admin-support-cases', statusFilter],
    queryFn: () => fetchAdminSupportCases(statusFilter || undefined),
  });

  const update = useMutation({
    mutationFn: ({ caseId, status, adminNotes }: { caseId: string; status: string; adminNotes?: string }) =>
      updateAdminSupportCase(caseId, { status, adminNotes }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['admin-support-cases'] }),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Tenant support"
        description="Platform cases from tenants — PG reports, payment disputes, and appeals."
      />

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s || 'all'}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={cn(
              'rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
              statusFilter === s
                ? 'border-admin bg-admin-soft text-admin-dark'
                : 'border-line bg-white text-ink-muted hover:border-admin/40 hover:text-ink',
            )}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {cases.isLoading ? (
        <p className="text-sm text-ink-muted">Loading cases…</p>
      ) : cases.isError ? (
        <p className="text-sm text-rust">
          {getApiErrorMessage(cases.error, 'Could not load support cases.')}
        </p>
      ) : !(cases.data ?? []).length ? (
        <EmptyState
          title="No support cases"
          description="No cases match this filter. New tenant reports will appear here."
        />
      ) : (
        <div className="space-y-3">
          {(cases.data ?? []).map((row) => (
            <Card key={row.case_id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{row.title}</p>
                  <p className="text-xs text-ink-muted">
                    {row.category.replace(/_/g, ' ')} · {row.tenant_name ?? '—'} ·{' '}
                    {row.property_name ?? 'No property'}
                  </p>
                </div>
                <Badge tone="neutral">{row.status}</Badge>
              </div>
              <p className="text-sm text-ink-muted whitespace-pre-wrap">{row.description}</p>
              {row.owner_name ? (
                <p className="text-xs text-ink-faint">Linked owner: {row.owner_name}</p>
              ) : null}
              <textarea
                className="w-full rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm"
                placeholder="Admin notes to send to tenant when resolving…"
                value={notesByCase[row.case_id] ?? row.admin_notes ?? ''}
                onChange={(e) =>
                  setNotesByCase((prev) => ({ ...prev, [row.case_id]: e.target.value }))
                }
              />
              <div className="flex flex-wrap gap-2 border-t border-line/70 pt-3">
                {(['IN_REVIEW', 'RESOLVED', 'CLOSED'] as const).map((status) => (
                  <Button
                    key={status}
                    variant="secondary"
                    className="text-xs"
                    disabled={update.isPending}
                    onClick={() => {
                      void update
                        .mutateAsync({
                          caseId: row.case_id,
                          status,
                          adminNotes: notesByCase[row.case_id] ?? row.admin_notes ?? undefined,
                        })
                        .catch((err) => window.alert(getApiErrorMessage(err, 'Update failed.')));
                    }}
                  >
                    Mark {status.replace('_', ' ').toLowerCase()}
                  </Button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
