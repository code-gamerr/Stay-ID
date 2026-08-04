import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { fetchAdminProperties, updateAdminProperty } from '../../../api/queries';

type ApprovalFilter = 'all' | 'PENDING' | 'APPROVED' | 'REJECTED';
type ActiveFilter = 'all' | 'active' | 'inactive';

function approvalTone(status: string): 'success' | 'warn' | 'danger' | 'neutral' {
  if (status === 'APPROVED') return 'success';
  if (status === 'PENDING') return 'warn';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function AdminPropertyVerificationPage() {
  const queryClient = useQueryClient();
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('all');
  const [statusFilter, setStatusFilter] = useState<ActiveFilter>('all');
  const properties = useQuery({ queryKey: ['admin-properties'], queryFn: fetchAdminProperties });

  const patch = useMutation({
    mutationFn: ({
      propertyId,
      body,
    }: {
      propertyId: string;
      body: { isActive?: boolean; approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' };
    }) => updateAdminProperty(propertyId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-properties'] }),
  });

  const filtered = useMemo(() => {
    let list = properties.data ?? [];
    if (approvalFilter !== 'all') {
      list = list.filter((p) => p.approval_status === approvalFilter);
    }
    if (statusFilter === 'active') return list.filter((p) => p.is_active);
    if (statusFilter === 'inactive') return list.filter((p) => !p.is_active);
    return list;
  }, [properties.data, approvalFilter, statusFilter]);

  const stats = useMemo(() => {
    const list = properties.data ?? [];
    return {
      total: list.length,
      pending: list.filter((p) => p.approval_status === 'PENDING').length,
      approved: list.filter((p) => p.approval_status === 'APPROVED').length,
      rejected: list.filter((p) => p.approval_status === 'REJECTED').length,
    };
  }, [properties.data]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Property verification"
        description="Review registered properties, approve new listings, and suspend active ones."
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Card><p className="text-xs text-ink-muted">Total</p><p className="text-2xl font-bold">{stats.total}</p></Card>
        <Card><p className="text-xs text-ink-muted">Pending</p><p className="text-2xl font-bold text-amber-700">{stats.pending}</p></Card>
        <Card><p className="text-xs text-ink-muted">Approved</p><p className="text-2xl font-bold text-emerald-700">{stats.approved}</p></Card>
        <Card><p className="text-xs text-ink-muted">Rejected</p><p className="text-2xl font-bold text-rust">{stats.rejected}</p></Card>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((s) => (
          <Button
            key={s}
            size="sm"
            variant={approvalFilter === s ? 'primary' : 'secondary'}
            onClick={() => setApprovalFilter(s)}
          >
            {s === 'all' ? 'All approvals' : s.charAt(0) + s.slice(1).toLowerCase()}
          </Button>
        ))}
        <span className="mx-1 w-px bg-line" />
        {(['all', 'active', 'inactive'] as const).map((s) => (
          <Button
            key={s}
            size="sm"
            variant={statusFilter === s ? 'primary' : 'secondary'}
            onClick={() => setStatusFilter(s)}
          >
            {s === 'all' ? 'All status' : s === 'active' ? 'Active' : 'Suspended'}
          </Button>
        ))}
      </div>

      {properties.isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {properties.isError && <EmptyState title="Could not load properties" />}
      <div className="space-y-3">
        {filtered.map((p) => (
          <Card key={p.property_id} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-ink">{p.property_name}</p>
              <p className="text-xs text-ink-muted">
                {p.city}, {p.state} · {p.property_type} · Owner: {p.owner_name}
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                {p.room_count} rooms · {p.stay_count} stays
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={approvalTone(p.approval_status)}>{p.approval_status}</Badge>
              <Badge tone={p.is_active ? 'success' : 'danger'}>{p.is_active ? 'Active' : 'Suspended'}</Badge>
              {p.approval_status === 'PENDING' && (
                <>
                  <Button
                    size="sm"
                    disabled={patch.isPending}
                    onClick={() =>
                      patch.mutate({
                        propertyId: p.property_id,
                        body: { approvalStatus: 'APPROVED', isActive: true },
                      })
                    }
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={patch.isPending}
                    onClick={() =>
                      patch.mutate({
                        propertyId: p.property_id,
                        body: { approvalStatus: 'REJECTED', isActive: false },
                      })
                    }
                  >
                    Reject
                  </Button>
                </>
              )}
              {p.approval_status === 'REJECTED' && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={patch.isPending}
                  onClick={() =>
                    patch.mutate({
                      propertyId: p.property_id,
                      body: { approvalStatus: 'APPROVED', isActive: true },
                    })
                  }
                >
                  Approve
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                disabled={patch.isPending}
                onClick={() =>
                  patch.mutate({ propertyId: p.property_id, body: { isActive: !p.is_active } })
                }
              >
                {p.is_active ? 'Suspend' : 'Activate'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
