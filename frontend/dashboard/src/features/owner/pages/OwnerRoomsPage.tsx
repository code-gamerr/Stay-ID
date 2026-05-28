import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import {
  archiveRoom,
  createRoom,
  fetchProperties,
  fetchRoomsDetailed,
  updateRoom,
} from '../../../api/queries';
import { Plus, Pencil, X, Check, Trash2, BedDouble, Users } from 'lucide-react';

type RoomDetailed = Awaited<ReturnType<typeof fetchRoomsDetailed>>[number];

function RoomCard({ room, propertyId, onRefresh }: {
  room: RoomDetailed;
  propertyId: string;
  onRefresh: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [roomNumber, setRoomNumber] = useState(room.roomNumber);
  const [floor, setFloor] = useState(room.floor ?? '');
  const [capacity, setCapacity] = useState(String(room.capacity));
  const [rent, setRent] = useState(String(room.monthlyRent));
  const [deposit, setDeposit] = useState(String(room.depositAmount));

  const edit = useMutation({
    mutationFn: () =>
      updateRoom(propertyId, room.roomId, {
        roomNumber,
        floor: floor || undefined,
        capacity: Number(capacity),
        monthlyRent: Number(rent),
        depositAmount: Number(deposit),
      }),
    onSuccess: () => { setEditing(false); onRefresh(); },
  });
  const archive = useMutation({
    mutationFn: () => archiveRoom(propertyId, room.roomId),
    onSuccess: onRefresh,
  });
  const toggleMaint = useMutation({
    mutationFn: () =>
      updateRoom(propertyId, room.roomId, {
        status: room.status === 'MAINTENANCE' ? 'ACTIVE' : 'MAINTENANCE',
      }),
    onSuccess: onRefresh,
  });

  const occupancyPct = room.capacity > 0
    ? Math.round((room.occupiedCount / room.capacity) * 100)
    : 0;

  const statusTone = room.status === 'MAINTENANCE'
    ? 'warn'
    : room.occupiedCount >= room.capacity
      ? 'danger'
      : room.occupiedCount > 0
        ? 'success'
        : 'neutral';

  const statusLabel = room.status === 'MAINTENANCE'
    ? 'Maintenance'
    : room.occupiedCount >= room.capacity
      ? 'Full'
      : room.occupiedCount > 0
        ? `${room.occupiedCount}/${room.capacity} occupied`
        : 'Vacant';

  if (editing) {
    return (
      <Card className="space-y-3">
        <h4 className="font-semibold text-ink">Edit Room {room.roomNumber}</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input label="Room number" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} />
          <Input label="Floor" value={floor} onChange={(e) => setFloor(e.target.value)} />
          <Input label="Capacity" type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          <Input label="Monthly rent (₹)" type="number" value={rent} onChange={(e) => setRent(e.target.value)} />
          <Input label="Deposit (₹)" type="number" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => edit.mutate()} disabled={edit.isPending}>
            <Check size={14} className="mr-1" /> Save
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>
            <X size={14} className="mr-1" /> Cancel
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-ink">Room {room.roomNumber}</h4>
        <Badge tone={statusTone}>{statusLabel}</Badge>
      </div>

      {room.floor && <p className="text-xs text-ink-muted">Floor {room.floor}</p>}

      <div className="grid grid-cols-3 gap-2 rounded-lg bg-surface-raised p-2 text-center">
        <div>
          <p className="text-sm font-bold text-ink">₹{room.monthlyRent.toLocaleString('en-IN')}</p>
          <p className="text-[10px] uppercase text-ink-muted">Rent/mo</p>
        </div>
        <div>
          <p className="text-sm font-bold text-ink">{room.capacity}</p>
          <p className="text-[10px] uppercase text-ink-muted">Capacity</p>
        </div>
        <div>
          <p className="text-sm font-bold text-ink">{room.bedCount}</p>
          <p className="text-[10px] uppercase text-ink-muted">Beds</p>
        </div>
      </div>

      {room.capacity > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-ink-muted">
            <span className="flex items-center gap-1"><Users size={12} /> Occupancy</span>
            <span>{occupancyPct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-surface-raised">
            <div
              className={`h-full rounded-full transition-all ${
                occupancyPct >= 90 ? 'bg-red-500' : occupancyPct >= 50 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${occupancyPct}%` }}
            />
          </div>
        </div>
      )}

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
              <BedDouble size={10} /> {b.bedLabel}
            </span>
          ))}
        </div>
      )}

      {room.occupants.length > 0 && (
        <div className="space-y-1 border-t border-line pt-2">
          {room.occupants.map((t) => (
            <p key={t.stayId} className="text-xs text-ink">
              <span className="font-medium">{t.fullName}</span>
              <span className="ml-2 text-ink-muted">{t.phone}</span>
            </p>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-2">
        <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
          <Pencil size={12} className="mr-1" /> Edit
        </Button>
        <Button size="sm" variant="secondary" onClick={() => toggleMaint.mutate()}>
          {room.status === 'MAINTENANCE' ? 'Mark active' : 'Mark maintenance'}
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => {
            if (confirm(`Archive Room ${room.roomNumber}? This cannot be undone.`)) archive.mutate();
          }}
        >
          <Trash2 size={12} className="mr-1" /> Archive
        </Button>
      </div>
    </Card>
  );
}

export function OwnerRoomsPage() {
  const queryClient = useQueryClient();
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const [propertyId, setPropertyId] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [roomNumber, setRoomNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [capacity, setCapacity] = useState('1');
  const [rent, setRent] = useState('');
  const [deposit, setDeposit] = useState('');

  const selectedId = propertyId || properties.data?.[0]?.propertyId || '';

  const rooms = useQuery({
    queryKey: ['rooms-detailed', selectedId],
    queryFn: () => fetchRoomsDetailed(selectedId),
    enabled: !!selectedId,
  });

  const addRoom = useMutation({
    mutationFn: () =>
      createRoom(selectedId, {
        roomNumber,
        floor: floor || undefined,
        capacity: Number(capacity),
        monthlyRent: Number(rent),
        depositAmount: Number(deposit),
      }),
    onSuccess: () => {
      setRoomNumber(''); setFloor(''); setCapacity('1'); setRent(''); setDeposit('');
      setShowAddForm(false);
      queryClient.invalidateQueries({ queryKey: ['rooms-detailed', selectedId] });
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    addRoom.mutate();
  }

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['rooms-detailed', selectedId] });

  const totalRooms = rooms.data?.length ?? 0;
  const totalCapacity = rooms.data?.reduce((s, r) => s + r.capacity, 0) ?? 0;
  const totalOccupied = rooms.data?.reduce((s, r) => s + r.occupiedCount, 0) ?? 0;
  const totalBeds = rooms.data?.reduce((s, r) => s + r.bedCount, 0) ?? 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="Rooms" description="Room inventory, capacity, and live occupancy." />
        {selectedId && (
          <Button onClick={() => setShowAddForm(!showAddForm)}>
            <Plus size={16} className="mr-1" /> Add room
          </Button>
        )}
      </div>

      {properties.data && properties.data.length > 1 && (
        <select
          className="rounded-xl border border-line px-3 py-2 text-sm"
          value={selectedId}
          onChange={(e) => setPropertyId(e.target.value)}
        >
          {properties.data.map((p) => (
            <option key={p.propertyId} value={p.propertyId}>{p.propertyName}</option>
          ))}
        </select>
      )}

      {selectedId && rooms.data && rooms.data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            ['Rooms', totalRooms],
            ['Capacity', totalCapacity],
            ['Occupied', totalOccupied],
            ['Beds', totalBeds],
          ].map(([label, val]) => (
            <Card key={String(label)} className="text-center">
              <p className="text-xs uppercase text-ink-muted">{label}</p>
              <p className="font-display text-2xl font-bold text-ink">{val}</p>
            </Card>
          ))}
        </div>
      )}

      {showAddForm && selectedId && (
        <Card>
          <h3 className="mb-3 font-semibold text-ink">New room</h3>
          <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-3">
            <Input label="Room number" required value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} />
            <Input label="Floor" value={floor} onChange={(e) => setFloor(e.target.value)} />
            <Input label="Capacity" type="number" required min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            <Input label="Monthly rent (₹)" type="number" required value={rent} onChange={(e) => setRent(e.target.value)} />
            <Input label="Deposit (₹)" type="number" required value={deposit} onChange={(e) => setDeposit(e.target.value)} />
            <div className="flex items-end gap-2">
              <Button type="submit" disabled={addRoom.isPending}>
                {addRoom.isPending ? 'Creating…' : 'Create room'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setShowAddForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      {!properties.data?.length && !properties.isLoading && (
        <EmptyState title="No properties" description="Add a property first to manage rooms." />
      )}

      {rooms.isLoading && <p className="text-sm text-ink-muted">Loading rooms…</p>}
      {rooms.data?.length === 0 && selectedId && !rooms.isLoading && (
        <EmptyState title="No rooms" description="Add rooms using the button above." />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.data?.map((room) => (
          <RoomCard key={room.roomId} room={room} propertyId={selectedId} onRefresh={refresh} />
        ))}
      </div>
    </div>
  );
}
