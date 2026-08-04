import { Injectable } from '@nestjs/common';
import { Prisma, BedStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class PropertyRepository {
  constructor(private readonly prisma: PrismaService) {}

  createProperty(data: Prisma.PropertyCreateInput) {
    return this.prisma.property.create({ data });
  }

  addRoom(data: Prisma.RoomCreateInput) {
    return this.prisma.room.create({ data });
  }

  updateProperty(propertyId: string, data: Prisma.PropertyUpdateInput) {
    return this.prisma.property.update({ where: { propertyId }, data });
  }

  updateRoom(roomId: string, data: Prisma.RoomUpdateInput) {
    return this.prisma.room.update({ where: { roomId }, data });
  }

  deactivateRoom(roomId: string) {
    return this.prisma.room.update({
      where: { roomId },
      data: { status: 'INACTIVE' },
    });
  }

  occupancyByProperty(propertyId: string) {
    return this.prisma.occupancy.findMany({
      where: { propertyId, isActive: true },
    });
  }

  countRooms(propertyId: string) {
    return this.prisma.room.findMany({ where: { propertyId, status: 'ACTIVE' } });
  }

  findAllActive(ownerId?: string, propertyIds?: string[], opts?: { forAdmin?: boolean }) {
    return this.prisma.property.findMany({
      where: {
        isActive: true,
        ...(opts?.forAdmin ? {} : { approvalStatus: 'APPROVED' }),
        ...(ownerId ? { ownerId } : {}),
        ...(propertyIds?.length ? { propertyId: { in: propertyIds } } : {}),
      },
      orderBy: { propertyName: 'asc' },
      include: {
        rooms: { where: { status: 'ACTIVE' } },
        _count: { select: { stays: true } },
      },
    });
  }

  findRoomsWithOccupancy(propertyId: string) {
    return this.prisma.room.findMany({
      where: { propertyId, status: 'ACTIVE' },
      orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
      include: {
        stays: {
          where: { status: { in: ['ACTIVE', 'CHECKOUT_PENDING'] } },
          include: { user: { select: { userId: true, fullName: true, phone: true } } },
          take: 1,
          orderBy: { checkinAt: 'desc' },
        },
      },
    });
  }

  roomSlotCounts(propertyId: string, excludeReservedUserId?: string) {
    return Promise.all([
      this.prisma.occupancy.groupBy({
        by: ['roomId'],
        where: { propertyId, isActive: true },
        _count: { _all: true },
      }),
      this.prisma.stay.groupBy({
        by: ['roomId'],
        where: {
          propertyId,
          status: 'RESERVED',
          ...(excludeReservedUserId ? { userId: { not: excludeReservedUserId } } : {}),
        },
        _count: { _all: true },
      }),
    ]);
  }

  findRoomById(roomId: string) {
    return this.prisma.room.findUnique({ where: { roomId } });
  }

  listAmenitiesCatalog() {
    return this.prisma.amenityCatalog.findMany({
      where: { isActive: true },
      orderBy: [{ category: 'asc' }, { label: 'asc' }],
    });
  }

  listPropertyAmenities(propertyId: string) {
    return this.prisma.propertyAmenity.findMany({
      where: { propertyId },
      include: { amenity: true },
      orderBy: { amenity: { label: 'asc' } },
    });
  }

  async upsertPropertyAmenities(
    propertyId: string,
    amenities: { amenityId: string; isAvailable: boolean; isPaid?: boolean; notes?: string }[],
  ) {
    return this.prisma.$transaction(async (tx) => {
      for (const entry of amenities) {
        await tx.propertyAmenity.upsert({
          where: { propertyId_amenityId: { propertyId, amenityId: entry.amenityId } },
          create: {
            propertyId,
            amenityId: entry.amenityId,
            isAvailable: entry.isAvailable,
            isPaid: entry.isPaid ?? false,
            notes: entry.notes,
          },
          update: {
            isAvailable: entry.isAvailable,
            isPaid: entry.isPaid ?? false,
            notes: entry.notes,
          },
        });
      }
      return tx.propertyAmenity.findMany({
        where: { propertyId },
        include: { amenity: true },
        orderBy: { amenity: { label: 'asc' } },
      });
    });
  }

  getOwnerById(ownerId: string) {
    return this.prisma.owner.findUnique({
      where: { ownerId },
      include: { settings: true, _count: { select: { properties: true } } },
    });
  }

  updateOwner(ownerId: string, data: Prisma.OwnerUpdateInput) {
    return this.prisma.owner.update({
      where: { ownerId },
      data,
      include: { settings: true, _count: { select: { properties: true } } },
    });
  }

  upsertOwnerSettings(ownerId: string, data: Prisma.OwnerSettingsUpdateInput) {
    return this.prisma.ownerSettings.upsert({
      where: { ownerId },
      create: {
        ownerId,
        notifyCheckin: (data.notifyCheckin as boolean | undefined) ?? true,
        notifyCheckout: (data.notifyCheckout as boolean | undefined) ?? true,
        notifyPaymentOverdue: (data.notifyPaymentOverdue as boolean | undefined) ?? true,
        notifyFraud: (data.notifyFraud as boolean | undefined) ?? true,
        rentSettlementCutoffDay:
          (data.rentSettlementCutoffDay as number | undefined) ?? 5,
        lateFeePercent: (data.lateFeePercent as number | undefined) ?? 0,
        lateFeeFixed: (data.lateFeeFixed as number | undefined) ?? 0,
        timezone: (data.timezone as string | undefined) ?? 'Asia/Kolkata',
        locale: (data.locale as string | undefined) ?? 'en-IN',
      },
      update: data,
    });
  }

  findAuthByOwnerId(ownerId: string) {
    return this.prisma.usersAuth.findFirst({ where: { ownerId, isActive: true } });
  }

  updateAuthPassword(authUserId: string, passwordHash: string) {
    return this.prisma.usersAuth.update({ where: { authUserId }, data: { passwordHash } });
  }

  listBeds(roomId: string) {
    return this.prisma.bed.findMany({
      where: { roomId },
      orderBy: { bedLabel: 'asc' },
    });
  }

  createBed(roomId: string, bedLabel: string) {
    return this.prisma.bed.create({
      data: { roomId, bedLabel, status: 'AVAILABLE' },
    });
  }

  updateBedStatus(bedId: string, status: BedStatus) {
    return this.prisma.bed.update({ where: { bedId }, data: { status } });
  }

  deleteBed(bedId: string) {
    return this.prisma.bed.delete({ where: { bedId } });
  }

  findBedById(bedId: string) {
    return this.prisma.bed.findUnique({ where: { bedId } });
  }

  deleteProperty(propertyId: string) {
    return this.prisma.property.update({
      where: { propertyId },
      data: { isActive: false },
    });
  }

  roomsWithBedCounts(propertyId: string) {
    return this.prisma.room.findMany({
      where: { propertyId, status: { not: 'INACTIVE' } },
      orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
      include: {
        beds: { select: { bedId: true, bedLabel: true, status: true } },
        stays: {
          where: { status: { in: ['ACTIVE', 'CHECKOUT_PENDING', 'RESERVED'] } },
          include: { user: { select: { userId: true, fullName: true, phone: true } } },
          orderBy: { checkinAt: 'desc' },
        },
        _count: { select: { beds: true } },
      },
    });
  }

  occupancyDetail(propertyId: string) {
    return this.prisma.room.findMany({
      where: { propertyId, status: 'ACTIVE' },
      orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
      include: {
        beds: { select: { bedId: true, bedLabel: true, status: true } },
        stays: {
          where: { status: { in: ['ACTIVE', 'CHECKOUT_PENDING'] } },
          include: {
            user: { select: { userId: true, fullName: true, phone: true } },
          },
        },
        _count: { select: { beds: true } },
      },
    });
  }
}
