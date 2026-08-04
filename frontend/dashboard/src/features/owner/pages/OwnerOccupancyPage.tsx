import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { PropertyContextPicker } from '../../../components/owner/PropertyContextPicker';
import { fetchOccupancyDetail } from '../../../api/queries';
import { BedDouble, Users } from 'lucide-react';
import { useSessionStore } from '../../../store/session';

export function OwnerOccupancyPage() {
  const propertyId = useSessionStore((s) => s.selectedPropertyId) ?? '';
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
        <PropertyContextPicker />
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
                    ? d.overallOccupancyPct >= 90 ? 'text-danger' : d.overallOccupancyPct >= 60 ? 'text-warn' : 'text-success'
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
                    d.overallOccupancyPct >= 90 ? 'bg-danger' : d.overallOccupancyPct >= 60 ? 'bg-warn' : 'bg-success'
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
              const barColor = pct >= 90 ? 'bg-danger' : pct >= 50 ? 'bg-warn' : 'bg-success';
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
