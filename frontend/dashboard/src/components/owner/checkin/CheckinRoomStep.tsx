import { Building2, Check, DoorOpen, IndianRupee, Shield, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import type { PropertyRow, RoomRow } from '../../../types/api';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { cn } from '../../../lib/cn';
import { roomAvailabilityLabel } from '../../../lib/room-availability';

function availabilityTone(label: string): 'success' | 'brand' | 'warn' {
  if (label === 'Vacant') return 'success';
  if (label === 'Full') return 'warn';
  return 'brand';
}

function formatInr(n: number) {
  return n.toLocaleString('en-IN');
}

type Props = {
  properties: PropertyRow[] | undefined;
  propertiesLoading: boolean;
  selectedPropertyId: string;
  onPropertyChange: (propertyId: string) => void;
  roomsLoading: boolean;
  rooms: RoomRow[] | undefined;
  availableRooms: RoomRow[];
  roomId: string;
  onRoomSelect: (roomId: string) => void;
  onContinue: () => void;
  canContinue: boolean;
};

export function CheckinRoomStep({
  properties,
  propertiesLoading,
  selectedPropertyId,
  onPropertyChange,
  roomsLoading,
  rooms,
  availableRooms,
  roomId,
  onRoomSelect,
  onContinue,
  canContinue,
}: Props) {
  if (!propertiesLoading && !properties?.length) {
    return (
      <Card className="p-6">
        <EmptyState title="No properties" description="Create a property before check-in." />
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-line/70 bg-gradient-to-br from-brand/5 via-white to-slate-50/80 px-6 py-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <DoorOpen size={22} strokeWidth={2} />
          </div>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-ink">Assign a room</h3>
            <p className="mt-0.5 text-sm text-ink-muted">
              Pick a property, then tap a room with free capacity.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-8 p-6">
        {properties && properties.length > 0 && (
          <section className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Property</p>
            <div className="flex flex-wrap gap-2">
              {properties.map((p) => {
                const selected = p.propertyId === selectedPropertyId;
                return (
                  <button
                    key={p.propertyId}
                    type="button"
                    onClick={() => onPropertyChange(p.propertyId)}
                    className={cn(
                      'inline-flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition-all duration-200',
                      selected
                        ? 'border-brand bg-brand text-white shadow-md shadow-brand/20'
                        : 'border-line bg-white text-ink hover:border-brand/35 hover:bg-brand/5',
                    )}
                  >
                    <Building2 size={18} className={selected ? 'opacity-90' : 'text-brand'} />
                    {p.propertyName}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Available rooms
            </p>
            {rooms && !roomsLoading && (
              <span className="text-xs text-ink-muted">
                {availableRooms.length} of {rooms.length} selectable
              </span>
            )}
          </div>

          {roomsLoading && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-36 animate-pulse rounded-2xl border border-line/60 bg-slate-100/80"
                />
              ))}
            </div>
          )}

          {!roomsLoading && rooms && availableRooms.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {availableRooms.map((r) => {
                const selected = roomId === r.room_id;
                const availLabel = roomAvailabilityLabel(r);
                return (
                  <motion.button
                    key={r.room_id}
                    type="button"
                    layout
                    onClick={() => onRoomSelect(r.room_id)}
                    whileTap={{ scale: 0.98 }}
                    className={cn(
                      'group relative w-full rounded-2xl border p-4 text-left transition-all duration-200',
                      selected
                        ? 'border-brand bg-gradient-to-br from-brand/8 to-white shadow-md ring-2 ring-brand/25'
                        : 'border-line/80 bg-white hover:border-brand/30 hover:shadow-sm',
                    )}
                  >
                    {selected && (
                      <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white shadow-sm">
                        <Check size={16} strokeWidth={2.5} />
                      </span>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pr-8">
                      <span className="text-xl font-bold tracking-tight text-ink">
                        Room {r.room_number}
                      </span>
                      <Badge tone={availabilityTone(availLabel)}>{availLabel}</Badge>
                    </div>
                    {r.floor != null && r.floor !== '' && (
                      <p className="mt-1 text-xs text-ink-muted">Floor {r.floor}</p>
                    )}
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-paper/80 px-3 py-2.5">
                        <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                          <IndianRupee size={12} />
                          Rent / mo
                        </p>
                        <p className="mt-0.5 text-base font-bold text-ink">
                          ₹{formatInr(r.monthly_rent)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-paper/80 px-3 py-2.5">
                        <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                          <Shield size={12} />
                          Deposit
                        </p>
                        <p className="mt-0.5 text-base font-bold text-ink">
                          {r.deposit_amount > 0 ? `₹${formatInr(r.deposit_amount)}` : '—'}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                      <Users size={14} />
                      {r.occupied_count} of {r.capacity} beds in use
                    </p>
                  </motion.button>
                );
              })}
            </div>
          )}

          {!roomsLoading && rooms && rooms.length > 0 && availableRooms.length === 0 && (
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 px-4 py-4 text-sm text-amber-950">
              All rooms are at capacity. Complete or cancel pending check-ins, or increase capacity
              under Property → Rooms.
            </div>
          )}
        </section>

        <div className="flex justify-end border-t border-line/70 pt-5">
          <Button size="lg" disabled={!canContinue} onClick={onContinue}>
            Continue to payment breakdown
          </Button>
        </div>
      </div>
    </Card>
  );
}
