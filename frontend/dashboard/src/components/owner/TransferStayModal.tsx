import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRightLeft, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchPropertyRooms, fetchTransferBillingPreview } from '../../api/queries';
import type { PropertyRow } from '../../types/api';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';
import { roomAvailabilityLabel, roomHasAvailableSlots } from '../../lib/room-availability';
import { ease } from '../motion/motion';

type Props = {
  open: boolean;
  stayId: string;
  userId: string;
  propertyId: string;
  currentRoomId?: string;
  currentRoomNumber?: string;
  properties: PropertyRow[] | undefined;
  submitting?: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: (body: { roomId: string }) => void;
};

function formatInr(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

export function TransferStayModal({
  open,
  stayId,
  userId,
  propertyId,
  currentRoomId,
  currentRoomNumber,
  properties,
  submitting,
  error,
  onClose,
  onConfirm,
}: Props) {
  const [selectedPropertyId, setSelectedPropertyId] = useState(propertyId);
  const [roomId, setRoomId] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedPropertyId(propertyId);
    setRoomId('');
  }, [open, propertyId, stayId]);

  const rooms = useQuery({
    queryKey: ['transfer-rooms', selectedPropertyId, userId],
    queryFn: () => fetchPropertyRooms(selectedPropertyId, userId),
    enabled: open && Boolean(selectedPropertyId),
  });

  const billingPreview = useQuery({
    queryKey: ['transfer-billing-preview', stayId, roomId],
    queryFn: () => fetchTransferBillingPreview(stayId, roomId),
    enabled: open && Boolean(roomId),
  });

  const availableRooms = useMemo(() => {
    return (rooms.data ?? []).filter((r) => {
      if (currentRoomId && r.room_id === currentRoomId) return false;
      if (currentRoomNumber && r.room_number === currentRoomNumber) return false;
      return roomHasAvailableSlots(r);
    });
  }, [rooms.data, currentRoomId, currentRoomNumber]);

  const selectedRoom = availableRooms.find((r) => r.room_id === roomId);
  const preview = billingPreview.data;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!roomId) return;
    onConfirm({ roomId });
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.form
            className="w-full max-w-lg rounded-2xl border border-line bg-white p-6 shadow-xl"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22, ease }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <ArrowRightLeft size={20} className="mt-0.5 text-brand" />
                <div>
                  <h3 className="font-display font-bold text-ink">Transfer stay</h3>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    Move this tenant to another room. Rent and deposit update automatically.
                  </p>
                </div>
              </div>
              <button type="button" className="text-ink-muted hover:text-ink" onClick={onClose}>
                <X size={20} />
              </button>
            </div>

            {properties && properties.length > 1 && (
              <div className="mb-4">
                <p className="mb-1 text-xs font-semibold uppercase text-ink-muted">Property</p>
                <select
                  value={selectedPropertyId}
                  onChange={(e) => {
                    setSelectedPropertyId(e.target.value);
                    setRoomId('');
                  }}
                  className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
                >
                  {properties.map((p) => (
                    <option key={p.propertyId} value={p.propertyId}>
                      {p.propertyName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="mb-4">
              <p className="mb-2 text-xs font-semibold uppercase text-ink-muted">New room</p>
              {rooms.isLoading && <p className="text-sm text-ink-muted">Loading rooms…</p>}
              {!rooms.isLoading && availableRooms.length === 0 && (
                <p className="text-sm text-ink-muted">No available rooms with free capacity.</p>
              )}
              <div className="max-h-56 space-y-2 overflow-y-auto">
                {availableRooms.map((room) => {
                  const selected = room.room_id === roomId;
                  return (
                    <button
                      key={room.room_id}
                      type="button"
                      onClick={() => setRoomId(room.room_id)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition',
                        selected
                          ? 'border-brand bg-brand-soft/50'
                          : 'border-line hover:border-brand/40',
                      )}
                    >
                      <div>
                        <span className="font-medium text-ink">Room {room.room_number}</span>
                        <p className="text-xs text-ink-muted">
                          Rent {formatInr(room.monthly_rent)} · Deposit {formatInr(room.deposit_amount)}
                        </p>
                      </div>
                      <span className="text-xs text-ink-muted">{roomAvailabilityLabel(room)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedRoom && preview ? (
              <div className="mb-4 rounded-xl border border-brand/20 bg-brand-soft/20 px-3 py-3 text-sm">
                <p className="text-xs font-bold uppercase text-ink-muted">Billing after transfer</p>
                <ul className="mt-2 space-y-1 text-ink-muted">
                  <li className="flex justify-between">
                    <span>Monthly rent</span>
                    <span className="font-semibold text-ink">
                      {formatInr(preview.old_monthly_rent)} → {formatInr(preview.new_monthly_rent)}
                      {preview.rent_difference !== 0 ? (
                        <span className={preview.rent_difference > 0 ? 'text-rust' : 'text-success'}>
                          {' '}
                          ({preview.rent_difference > 0 ? '+' : ''}
                          {formatInr(preview.rent_difference)})
                        </span>
                      ) : null}
                    </span>
                  </li>
                  <li className="flex justify-between">
                    <span>Security deposit</span>
                    <span className="font-semibold text-ink">
                      {formatInr(preview.old_deposit)} → {formatInr(preview.new_deposit)}
                    </span>
                  </li>
                  {preview.deposit_top_up_due > 0 ? (
                    <li className="flex justify-between text-rust">
                      <span>Additional deposit due</span>
                      <span className="font-semibold">{formatInr(preview.deposit_top_up_due)}</span>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}

            {error && (
              <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={!roomId || submitting}>
                {submitting ? 'Transferring…' : 'Transfer'}
              </Button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
