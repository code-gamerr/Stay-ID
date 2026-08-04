import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { DataTable } from '../../../components/ui/DataTable';
import { Badge } from '../../../components/ui/Badge';
import { PropertyContextPicker } from '../../../components/owner/PropertyContextPicker';
import {
  createComplaint,
  fetchComplaintCategories,
  fetchComplaints,
  updateComplaintStatus,
} from '../../../api/queries';
import { formatDateTimeDisplay } from '../../../lib/date-iso';
import {
  complaintStatusTone,
  formatComplaintStatus,
  type OwnerComplaint,
} from '../../../types/complaint';
import { useSessionStore } from '../../../store/session';

export function OwnerComplaintsPage() {
  const propertyId = useSessionStore((s) => s.selectedPropertyId) ?? '';
  const [statusFilter, setStatusFilter] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [resolveId, setResolveId] = useState<string | null>(null);
  const [resolveNote, setResolveNote] = useState('');
  const [resolveStatus, setResolveStatus] = useState('IN_PROGRESS');
  const categories = useQuery({ queryKey: ['complaint-categories'], queryFn: fetchComplaintCategories });
  const complaints = useQuery({
    queryKey: ['complaints', propertyId],
    queryFn: () => fetchComplaints(propertyId || undefined) as Promise<OwnerComplaint[]>,
  });
  const queryClient = useQueryClient();

  function invalidateComplaintQueries() {
    void queryClient.invalidateQueries({ queryKey: ['complaints'] });
    void queryClient.invalidateQueries({ queryKey: ['complaints-open-count'] });
  }

  const create = useMutation({
    mutationFn: () =>
      createComplaint({ propertyId, categoryId, title, description }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      invalidateComplaintQueries();
    },
  });
  const updateStatus = useMutation({
    mutationFn: () =>
      updateComplaintStatus(resolveId!, { status: resolveStatus, message: resolveNote || undefined }),
    onSuccess: () => {
      setResolveId(null);
      setResolveNote('');
      setResolveStatus('IN_PROGRESS');
      invalidateComplaintQueries();
    },
  });

  const rows = (complaints.data ?? []).filter((c) => !statusFilter || c.status === statusFilter);
  const selectedComplaint = rows.find((c) => c.complaint_id === resolveId) ?? null;
  const selectedIndex = selectedComplaint ? rows.indexOf(selectedComplaint) + 1 : 0;

  function openUpdatePanel(complaint: OwnerComplaint) {
    setResolveId(complaint.complaint_id);
    setResolveNote('');
    setResolveStatus(complaint.status === 'OPEN' ? 'IN_PROGRESS' : complaint.status);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Complaints" description="Track and resolve tenant complaints." />
      <Card className="space-y-3">
        <PropertyContextPicker />
        <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
          <select
            className="rounded-xl border border-line px-3 py-2 text-sm"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value="">Category</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.categoryId} value={c.categoryId}>{c.label}</option>
            ))}
          </select>
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} required className="sm:col-span-2" />
          <Button type="submit" disabled={!propertyId || create.isPending}>Create complaint</Button>
        </form>
      </Card>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-line px-3 py-2 text-sm"
          >
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>
          {complaints.isLoading ? (
            <p className="text-sm text-ink-muted">Loading complaints…</p>
          ) : (
            <p className="text-sm text-ink-muted">
              {rows.length} complaint{rows.length === 1 ? '' : 's'}
            </p>
          )}
        </div>
        <DataTable
          columns={[
            {
              key: 'index',
              header: '#',
              render: (row: OwnerComplaint) => {
                const index = rows.indexOf(row) + 1;
                return <span className="font-semibold text-ink-muted">{index}</span>;
              },
            },
            {
              key: 'tenant_name',
              header: 'Tenant',
              render: (row: OwnerComplaint) => (
                <div className="min-w-[8rem]">
                  <p className="font-medium text-ink">{row.tenant_name ?? '—'}</p>
                  {row.tenant_phone ? (
                    <p className="text-xs text-ink-muted">{row.tenant_phone}</p>
                  ) : null}
                </div>
              ),
            },
            {
              key: 'title',
              header: 'Complaint',
              render: (row: OwnerComplaint) => (
                <div className="min-w-[12rem] max-w-xs">
                  <p className="font-medium text-ink">{row.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">{row.description}</p>
                  <p className="mt-1 text-[11px] text-ink-faint">
                    {[row.category, row.property_name, row.room_number ? `Room ${row.room_number}` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (row: OwnerComplaint) => (
                <Badge tone={complaintStatusTone(row.status)}>{formatComplaintStatus(row.status)}</Badge>
              ),
            },
            {
              key: 'priority',
              header: 'Priority',
              render: (row: OwnerComplaint) => (
                <Badge tone={row.priority === 'HIGH' ? 'danger' : row.priority === 'LOW' ? 'neutral' : 'warn'}>
                  {row.priority}
                </Badge>
              ),
            },
            {
              key: 'created_at',
              header: 'Filed',
              render: (row: OwnerComplaint) => (
                <span className="whitespace-nowrap text-xs text-ink-muted">
                  {formatDateTimeDisplay(row.created_at)}
                </span>
              ),
            },
            {
              key: 'actions',
              header: '',
              render: (row: OwnerComplaint) => {
                if (row.status === 'CLOSED' || row.status === 'RESOLVED') return null;
                return (
                  <Button size="sm" variant="secondary" onClick={() => openUpdatePanel(row)}>
                    Update
                  </Button>
                );
              },
            },
          ]}
          rows={rows}
          emptyMessage="No complaints"
        />
      </Card>
      {selectedComplaint && selectedIndex > 0 && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-ink">Update complaint #{selectedIndex}</h3>
              <p className="mt-1 text-sm text-ink-muted">
                Review tenant details before changing status.
              </p>
            </div>
            <Badge tone={complaintStatusTone(selectedComplaint.status)}>
              {formatComplaintStatus(selectedComplaint.status)}
            </Badge>
          </div>
          <div className="rounded-xl border border-line bg-paper/60 p-4 text-sm">
            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Tenant</dt>
                <dd className="mt-1 font-medium text-ink">
                  {selectedComplaint.tenant_name ?? 'Unknown tenant'}
                  {selectedComplaint.tenant_phone ? (
                    <span className="block text-xs font-normal text-ink-muted">
                      {selectedComplaint.tenant_phone}
                    </span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Property</dt>
                <dd className="mt-1 font-medium text-ink">
                  {selectedComplaint.property_name}
                  {selectedComplaint.room_number ? (
                    <span className="block text-xs font-normal text-ink-muted">
                      Room {selectedComplaint.room_number}
                    </span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Category</dt>
                <dd className="mt-1 font-medium text-ink">{selectedComplaint.category}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Filed on</dt>
                <dd className="mt-1 font-medium text-ink">
                  {formatDateTimeDisplay(selectedComplaint.created_at)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Title</dt>
                <dd className="mt-1 font-medium text-ink">{selectedComplaint.title}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Description</dt>
                <dd className="mt-1 whitespace-pre-wrap text-ink">{selectedComplaint.description}</dd>
              </div>
            </dl>
            {selectedComplaint.user_id ? (
              <Link
                to={`/owner/tenants/${selectedComplaint.user_id}`}
                className="mt-4 inline-flex text-sm font-semibold text-brand hover:underline"
              >
                View tenant profile
              </Link>
            ) : null}
          </div>
          <select
            value={resolveStatus}
            onChange={(e) => setResolveStatus(e.target.value)}
            className="w-full rounded-xl border border-line px-3 py-2 text-sm"
          >
            <option value="ASSIGNED">Assign</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="RESOLVED">Resolve</option>
            <option value="CLOSED">Close</option>
          </select>
          <Input
            label="Resolution notes"
            value={resolveNote}
            onChange={(e) => setResolveNote(e.target.value)}
            hint="Optional note recorded in complaint history."
          />
          <div className="flex gap-2">
            <Button disabled={updateStatus.isPending} onClick={() => updateStatus.mutate()}>
              Save
            </Button>
            <Button variant="secondary" onClick={() => setResolveId(null)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
