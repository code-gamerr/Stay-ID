import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

export type CheckinMeta = {
  propertyId: string;
  roomId: string;
  userId: string;
  bedId?: string;
};

// Always lock the tenant before the destination room. Under READ COMMITTED,
// capacity and status reads then see commits from the previous allocator.
export async function lockAllocation(
  tx: Prisma.TransactionClient,
  dto: CheckinMeta,
  transferStayId?: string,
) {
  await tx.$queryRaw`SELECT user_id FROM identity.users WHERE user_id = ${dto.userId}::uuid FOR UPDATE`;
  await tx.$queryRaw`SELECT room_id FROM property.rooms WHERE room_id = ${dto.roomId}::uuid FOR UPDATE`;
  const existing = await tx.activeStayStatus.findUnique({
    where: { userId: dto.userId },
  });
  if (existing?.activeStay && !transferStayId) {
    throw new BadRequestException('Tenant already has an active stay');
  }

  if (transferStayId && (!existing?.activeStay || existing.currentStayId !== transferStayId)) {
    throw new ConflictException('Stay changed before the transfer');
  }

  const room = await tx.room.findUnique({ where: { roomId: dto.roomId } });
  if (!room || room.propertyId !== dto.propertyId) {
    throw new BadRequestException('Room does not belong to property');
  }

  if (room.status !== 'ACTIVE') throw new BadRequestException('Room is unavailable');

  if (dto.bedId) {
    await tx.$queryRaw`SELECT bed_id FROM property.beds WHERE bed_id = ${dto.bedId}::uuid FOR UPDATE`;
    const bed = await tx.bed.findUnique({ where: { bedId: dto.bedId } });
    if (!bed || bed.roomId !== dto.roomId) {
      throw new BadRequestException('Bed does not belong to room');
    }
    if (bed.status !== 'AVAILABLE') {
      throw new BadRequestException('Bed is not available');
    }
  }

  const reservedOtherTenant = await tx.stay.findFirst({
    where: { roomId: dto.roomId, status: 'RESERVED', userId: { not: dto.userId } },
    select: { stayId: true },
  });
  if (reservedOtherTenant) {
    throw new BadRequestException(
      'This room is waiting on another tenant’s check-in payment. Choose a different room or complete that check-in first.',
    );
  }

  const activeInRoom = await tx.occupancy.count({
    where: { roomId: dto.roomId, isActive: true },
  });
  if (activeInRoom >= room.capacity) {
    throw new BadRequestException('Room is at capacity');
  }
}
