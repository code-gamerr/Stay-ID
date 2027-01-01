-- Apply after the Prisma schema. Existing conflicts abort the whole change.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS stays_one_current_tenant
  ON stay.stays (user_id) WHERE status IN ('ACTIVE', 'CHECKOUT_PENDING', 'TRANSFER_PENDING');
CREATE UNIQUE INDEX IF NOT EXISTS stays_one_current_bed
  ON stay.stays (bed_id) WHERE bed_id IS NOT NULL
    AND status IN ('ACTIVE', 'CHECKOUT_PENDING', 'TRANSFER_PENDING');
CREATE UNIQUE INDEX IF NOT EXISTS occupancy_one_active_tenant
  ON property.occupancy (user_id) WHERE is_active;
CREATE UNIQUE INDEX IF NOT EXISTS stays_one_reservation_per_room
  ON stay.stays (room_id) WHERE status = 'RESERVED';
CREATE UNIQUE INDEX IF NOT EXISTS payments_one_scheduled_rent_per_cycle
  ON stay.payments (stay_id, due_at)
  WHERE payment_type = 'RENT' AND due_at IS NOT NULL AND reference LIKE 'rent-cycle:%';
COMMIT;
