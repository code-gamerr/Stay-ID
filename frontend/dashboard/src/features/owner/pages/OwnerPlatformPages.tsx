import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { DataTable } from '../../../components/ui/DataTable';
import { Badge } from '../../../components/ui/Badge';
import {
  createComplaint,
  createMaintenance,
  fetchComplaintCategories,
  fetchComplaints,
  fetchMaintenance,
  fetchProperties,
  fetchPropertyOccupancy,
  fetchOccupancyDetail,
  fetchRoomBeds,
  createBed,
  deleteBed,
  updateBedStatus,
  fetchPropertyRooms,
  fetchTokens,
  fetchRefunds,
  fetchAutomationRules,
  fetchScheduledNotifications,
  fetchAnnouncements,
  createAnnouncement,
} from '../../../api/queries';
import { BedDouble, Trash2, Users, ArrowUpDown } from 'lucide-react';

function PropertyPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  return (
    <select
      className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">Select property</option>
      {(properties.data ?? []).map((p) => (
        <option key={p.propertyId} value={p.propertyId}>
          {p.propertyName}
        </option>
      ))}
    </select>
  );
}

export function OwnerOccupancyPage() {
  const [propertyId, setPropertyId] = useState('');
  const summary = useQuery({
    queryKey: ['occupancy', propertyId],
    queryFn: () => fetchPropertyOccupancy(propertyId),
    enabled: !!propertyId,
  });
  const detail = useQuery({
    queryKey: ['occupancy-detail', propertyId],
    queryFn: () => fetchOccupancyDetail(propertyId),
    enabled: !!propertyId,
  });

  const d = detail.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Occupancy" description="Live capacity, bed availability, and per-room breakdown." />
      <Card className="max-w-md space-y-3">
        <label className="text-xs font-semibold uppercase text-ink-muted">Property</label>
        <PropertyPicker value={propertyId} onChange={setPropertyId} />
      </Card>

      {d && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ['Rooms', d.totalRooms],
              ['Capacity', d.totalCapacity],
              ['Occupied', d.totalOccupied],
              ['Available', d.totalAvailable],
              ['Occupancy %', `${d.overallOccupancyPct}%`],
            ].map(([label, val]) => (
              <Card key={String(label)} className="text-center">
                <p className="text-xs uppercase text-ink-muted">{label}</p>
                <p className={`font-display text-2xl font-bold ${
                  label === 'Occupancy %'
                    ? d.overallOccupancyPct >= 90 ? 'text-red-600' : d.overallOccupancyPct >= 60 ? 'text-amber-600' : 'text-emerald-600'
                    : 'text-ink'
                }`}>{val}</p>
              </Card>
            ))}
          </div>

          {d.totalCapacity > 0 && (
            <Card>
              <div className="mb-2 flex justify-between text-sm">
                <span className="font-medium text-ink">Overall occupancy</span>
                <span className="font-bold text-ink">{d.overallOccupancyPct}%</span>
              </div>
              <div className="h-4 w-full rounded-full bg-surface-raised">
                <div
                  className={`h-full rounded-full transition-all ${
                    d.overallOccupancyPct >= 90 ? 'bg-red-500' : d.overallOccupancyPct >= 60 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${d.overallOccupancyPct}%` }}
                />
              </div>
            </Card>
          )}

          <div className="space-y-3">
            <h3 className="font-semibold text-ink">Room-by-room breakdown</h3>
            {d.rooms.map((room) => {
              const pct = room.occupancyPct;
              const barColor = pct >= 90 ? 'bg-red-500' : pct >= 50 ? 'bg-amber-500' : 'bg-emerald-500';
              return (
                <Card key={room.roomId} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-ink">Room {room.roomNumber}</span>
                      {room.floor && <span className="ml-2 text-xs text-ink-muted">Floor {room.floor}</span>}
                    </div>
                    <Badge tone={pct >= 90 ? 'danger' : pct > 0 ? 'success' : 'neutral'}>
                      {room.occupiedCount}/{room.capacity} — {pct}%
                    </Badge>
                  </div>

                  <div className="h-2 w-full rounded-full bg-surface-raised">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>

                  {room.beds.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {room.beds.map((b) => (
                        <span
                          key={b.bedId}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            b.status === 'OCCUPIED' ? 'bg-blue-100 text-blue-700'
                              : b.status === 'MAINTENANCE' ? 'bg-amber-100 text-amber-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          <BedDouble size={10} /> {b.bedLabel} · {b.status.toLowerCase()}
                        </span>
                      ))}
                    </div>
                  )}

                  {room.tenants.length > 0 && (
                    <div className="border-t border-line pt-2">
                      <p className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase text-ink-muted">
                        <Users size={12} /> Tenants
                      </p>
                      {room.tenants.map((t) => (
                        <div key={t.stayId} className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink">{t.fullName}</span>
                          <span className="text-ink-muted">{t.phone}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {room.tenants.length === 0 && (
                    <p className="text-xs text-ink-muted">No tenants — room is vacant</p>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}

      {!propertyId && <EmptyState title="Select a property" description="Choose a property above to view occupancy breakdown." />}
    </div>
  );
}

export function OwnerBedsPage() {
  const [propertyId, setPropertyId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [bedLabel, setBedLabel] = useState('');
  const rooms = useQuery({
    queryKey: ['rooms', propertyId],
    queryFn: () => fetchPropertyRooms(propertyId),
    enabled: !!propertyId,
  });
  const beds = useQuery({
    queryKey: ['beds', propertyId, roomId],
    queryFn: () => fetchRoomBeds(propertyId, roomId),
    enabled: !!propertyId && !!roomId,
  });
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['beds', propertyId, roomId] });
  const add = useMutation({ mutationFn: () => createBed(propertyId, roomId, bedLabel), onSuccess: () => { setBedLabel(''); invalidate(); } });
  const remove = useMutation({ mutationFn: (bedId: string) => deleteBed(propertyId, roomId, bedId), onSuccess: invalidate });
  const toggle = useMutation({
    mutationFn: ({ bedId, status }: { bedId: string; status: string }) =>
      updateBedStatus(propertyId, roomId, bedId, status),
    onSuccess: invalidate,
  });

  const bedList = beds.data ?? [];
  const available = bedList.filter((b) => b.status === 'AVAILABLE').length;
  const occupied = bedList.filter((b) => b.status === 'OCCUPIED').length;
  const maintenance = bedList.filter((b) => b.status === 'MAINTENANCE').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Bed allocation" description="Manage beds within each room." />
      <Card className="grid gap-4 sm:grid-cols-3">
        <PropertyPicker value={propertyId} onChange={(id) => { setPropertyId(id); setRoomId(''); }} />
        <select
          className="rounded-xl border border-line bg-white px-3 py-2 text-sm"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
          disabled={!propertyId}
        >
          <option value="">Select room</option>
          {(rooms.data ?? []).map((r) => (
            <option key={r.room_id} value={r.room_id}>
              Room {r.room_number} (cap: {r.capacity})
            </option>
          ))}
        </select>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Input label="" placeholder="Bed label (A, B…)" value={bedLabel} onChange={(e) => setBedLabel(e.target.value)} />
          <Button type="submit" disabled={!bedLabel || !roomId || add.isPending}>Add</Button>
        </form>
      </Card>

      {roomId && bedList.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-4">
          <Card className="text-center">
            <p className="text-xs uppercase text-ink-muted">Total</p>
            <p className="text-2xl font-bold text-ink">{bedList.length}</p>
          </Card>
          <Card className="text-center">
            <p className="text-xs uppercase text-ink-muted">Available</p>
            <p className="text-2xl font-bold text-emerald-600">{available}</p>
          </Card>
          <Card className="text-center">
            <p className="text-xs uppercase text-ink-muted">Occupied</p>
            <p className="text-2xl font-bold text-blue-600">{occupied}</p>
          </Card>
          <Card className="text-center">
            <p className="text-xs uppercase text-ink-muted">Maintenance</p>
            <p className="text-2xl font-bold text-amber-600">{maintenance}</p>
          </Card>
        </div>
      )}

      <Card>
        {bedList.length > 0 ? (
          <div className="divide-y divide-line">
            {bedList.map((b) => {
              const color = b.status === 'OCCUPIED'
                ? 'bg-blue-100 text-blue-700'
                : b.status === 'MAINTENANCE'
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-emerald-100 text-emerald-700';
              return (
                <div key={b.bedId} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <BedDouble size={18} className="text-ink-muted" />
                    <span className="font-medium text-ink">{b.bedLabel}</span>
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${color}`}>
                      {b.status}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {b.status !== 'OCCUPIED' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          toggle.mutate({
                            bedId: b.bedId,
                            status: b.status === 'MAINTENANCE' ? 'AVAILABLE' : 'MAINTENANCE',
                          })
                        }
                      >
                        <ArrowUpDown size={12} className="mr-1" />
                        {b.status === 'MAINTENANCE' ? 'Mark available' : 'Mark maintenance'}
                      </Button>
                    )}
                    {b.status !== 'OCCUPIED' && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          if (confirm(`Delete bed ${b.bedLabel}?`)) remove.mutate(b.bedId);
                        }}
                      >
                        <Trash2 size={12} />
                      </Button>
                    )}
                    {b.status === 'OCCUPIED' && (
                      <span className="text-xs text-ink-muted">Checkout tenant to modify</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState title={roomId ? 'No beds in this room' : 'Select a room'} description={roomId ? 'Add beds using the form above.' : 'Pick a property and room to manage beds.'} />
        )}
      </Card>
    </div>
  );
}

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

export function OwnerComplaintsPage() {
  const [propertyId, setPropertyId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const categories = useQuery({ queryKey: ['complaint-categories'], queryFn: fetchComplaintCategories });
  const complaints = useQuery({
    queryKey: ['complaints', propertyId],
    queryFn: () => fetchComplaints(propertyId || undefined),
  });
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: () =>
      createComplaint({ propertyId, categoryId, title, description }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Complaints" description="Track and resolve tenant complaints." />
      <Card className="space-y-3">
        <PropertyPicker value={propertyId} onChange={setPropertyId} />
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
      <Card>
        <DataTable
          columns={[
            { key: 'title', header: 'Title' },
            { key: 'status', header: 'Status' },
            { key: 'priority', header: 'Priority' },
          ]}
          rows={(complaints.data as Record<string, unknown>[]) ?? []}
          emptyMessage="No complaints"
        />
      </Card>
    </div>
  );
}

export function OwnerMaintenancePage() {
  const [propertyId, setPropertyId] = useState('');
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
        <PropertyPicker value={propertyId} onChange={setPropertyId} />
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

export function OwnerNotificationsPage() {
  const scheduled = useQuery({ queryKey: ['scheduled-notifications'], queryFn: fetchScheduledNotifications });
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Notification center" description="Scheduled and queued notifications." />
      <Card>
        <DataTable
          columns={[
            { key: 'channel', header: 'Channel' },
            { key: 'status', header: 'Status' },
            { key: 'scheduledAt', header: 'Scheduled', render: (r) => String(r.scheduledAt ?? '—') },
          ]}
          rows={(scheduled.data as Record<string, unknown>[]) ?? []}
          emptyMessage="No scheduled notifications"
        />
      </Card>
    </div>
  );
}

export function OwnerCommunicationPage() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const list = useQuery({ queryKey: ['announcements'], queryFn: fetchAnnouncements });
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: () => createAnnouncement({ title, body }),
    onSuccess: () => {
      setTitle('');
      setBody('');
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Communication center" description="Building-wide announcements." />
      <Card className="space-y-3">
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input label="Message" value={body} onChange={(e) => setBody(e.target.value)} />
        <Button onClick={() => create.mutate()} disabled={create.isPending}>Publish</Button>
      </Card>
      <Card>
        <DataTable
          columns={[
            { key: 'title', header: 'Title' },
            { key: 'publishedAt', header: 'Published', render: (r) => String(r.publishedAt ?? '—') },
          ]}
          rows={(list.data as Record<string, unknown>[]) ?? []}
          emptyMessage="No announcements"
        />
      </Card>
    </div>
  );
}

export function OwnerReceiptsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Receipts" description="Generated after invoice payment (Phase 3 PDF export)." />
      <EmptyState title="Receipt PDF generation" description="Create rent invoices from Payments, then receipts will attach automatically in the next billing release." />
    </div>
  );
}
