import type { RoomRow } from '../types/api';

/** Room has at least one slot for a new check-in (capacity minus active occupants and pending payments). */
export function roomHasAvailableSlots(room: RoomRow): boolean {
  if (room.available_slots != null) return room.available_slots > 0;
  const occupied = room.occupied_count ?? (room.tenant ? 1 : 0);
  const pending = room.pending_checkins ?? 0;
  return room.capacity - occupied - pending > 0;
}

export function roomAvailabilityLabel(room: RoomRow): string {
  const available =
    room.available_slots ??
    Math.max(0, room.capacity - (room.occupied_count ?? 0) - (room.pending_checkins ?? 0));
  if (available <= 0) return 'Full';
  if (available === room.capacity) return 'Vacant';
  return `${available} of ${room.capacity} free`;
}
