import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PropertyContextPicker } from '../../../components/owner/PropertyContextPicker';
import {
  fetchRoomBeds,
  createBed,
  deleteBed,
  updateBedStatus,
  fetchPropertyRooms,
} from '../../../api/queries';
import { BedDouble, Trash2, ArrowUpDown } from 'lucide-react';
import { useSessionStore } from '../../../store/session';

export function OwnerBedsPage() {
  const propertyId = useSessionStore((s) => s.selectedPropertyId) ?? '';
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
        <PropertyContextPicker onChange={() => setRoomId('')} />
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
