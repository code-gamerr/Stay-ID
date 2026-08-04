import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { BedStatus } from '@prisma/client';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { PrismaService } from '../../../database/prisma.service';
import { CreatePropertyDto } from '../dto/create-property.dto';
import { CreateRoomDto } from '../dto/create-room.dto';
import { UpdatePropertyDto } from '../dto/update-property.dto';
import { UpdateRoomDto } from '../dto/update-room.dto';
import { UpsertPropertyAmenitiesDto } from '../dto/upsert-property-amenities.dto';
import { UpdateOwnerProfileDto } from '../dto/update-owner-profile.dto';
import { UpdateOwnerSettingsDto } from '../dto/update-owner-settings.dto';
import { ChangeOwnerPasswordDto } from '../dto/change-owner-password.dto';
import { PropertyRepository } from '../repositories/property.repository';

@Injectable()
export class PropertyService {
  constructor(
    private readonly repo: PropertyRepository,
    private readonly prisma: PrismaService,
  ) {}

  create(dto: CreatePropertyDto, user: AuthUser) {
    const ownerId = isAdmin(user) ? dto.ownerId : user.ownerId;
    if (!ownerId) {
      throw new BadRequestException('ownerId is required for property creation');
    }
    if (!isAdmin(user) && dto.ownerId && dto.ownerId !== user.ownerId) {
      throw new ForbiddenException('Cannot create property for another owner');
    }
    return this.repo.createProperty({
      owner: { connect: { ownerId } },
      propertyName: dto.propertyName,
      propertyType: dto.propertyType,
      address: dto.address,
      city: dto.city,
      state: dto.state,
      pincode: dto.pincode,
      approvalStatus: isAdmin(user) ? 'APPROVED' : 'PENDING',
    });
  }

  addRoom(propertyId: string, dto: CreateRoomDto) {
    return this.repo.addRoom({
      property: { connect: { propertyId } },
      roomNumber: dto.roomNumber,
      floor: dto.floor,
      capacity: dto.capacity,
      monthlyRent: dto.monthlyRent,
      depositAmount: dto.depositAmount,
    });
  }

  async list(user: AuthUser) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    if (!isAdmin(user) && !ownerId) return [];
    let propertyIds: string[] | undefined;
    const subOwner = await this.prisma.subOwner.findUnique({
      where: { authUserId: user.sub },
    });
    if (subOwner?.isActive && subOwner.propertyIds.length > 0) {
      propertyIds = subOwner.propertyIds;
    }
    return this.repo.findAllActive(ownerId, propertyIds, { forAdmin: isAdmin(user) });
  }

  async assertPropertyAccess(propertyId: string, user: AuthUser) {
    const properties = await this.list(user);
    if (!properties.some((p) => p.propertyId === propertyId)) {
      throw new ForbiddenException('Property not accessible');
    }
  }

  async listRooms(propertyId: string, user: AuthUser, checkinUserId?: string) {
    await this.assertPropertyAccess(propertyId, user);
    const [rooms, [occupancyByRoom, reservedByRoom]] = await Promise.all([
      this.repo.findRoomsWithOccupancy(propertyId),
      this.repo.roomSlotCounts(propertyId, checkinUserId),
    ]);

    const occupiedMap = new Map(
      occupancyByRoom.map((r) => [r.roomId, r._count._all]),
    );
    const reservedMap = new Map(
      reservedByRoom.map((r) => [r.roomId, r._count._all]),
    );

    return rooms.map((room) => {
      const stay = room.stays[0];
      const occupied_count = occupiedMap.get(room.roomId) ?? 0;
      const pending_checkins = reservedMap.get(room.roomId) ?? 0;
      const available_slots = Math.max(0, room.capacity - occupied_count - pending_checkins);

      return {
        room_id: room.roomId,
        room_number: room.roomNumber,
        floor: room.floor,
        capacity: room.capacity,
        occupied_count,
        pending_checkins,
        available_slots,
        monthly_rent: Number(room.monthlyRent),
        deposit_amount: Number(room.depositAmount),
        status: room.status,
        tenant: stay
          ? {
              user_id: stay.user.userId,
              full_name: stay.user.fullName,
              phone: stay.user.phone,
              stay_id: stay.stayId,
              checkin_at: stay.checkinAt,
              stay_status: stay.status,
            }
          : null,
      };
    });
  }

  async updateProperty(propertyId: string, dto: UpdatePropertyDto, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    return this.repo.updateProperty(propertyId, dto);
  }

  async updateRoom(propertyId: string, roomId: string, dto: UpdateRoomDto, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    const room = await this.repo.findRoomById(roomId);
    if (!room || room.propertyId !== propertyId) {
      throw new NotFoundException('Room not found for this property');
    }
    return this.repo.updateRoom(roomId, dto);
  }

  async archiveRoom(propertyId: string, roomId: string, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    const room = await this.repo.findRoomById(roomId);
    if (!room || room.propertyId !== propertyId) {
      throw new NotFoundException('Room not found for this property');
    }
    return this.repo.deactivateRoom(roomId);
  }

  async amenitiesCatalog() {
    return this.repo.listAmenitiesCatalog();
  }

  async listAmenities(propertyId: string, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    return this.repo.listPropertyAmenities(propertyId);
  }

  async upsertAmenities(propertyId: string, dto: UpsertPropertyAmenitiesDto, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    return this.repo.upsertPropertyAmenities(propertyId, dto.amenities);
  }

  async ownerProfile(user: AuthUser) {
    if (!user.ownerId) throw new ForbiddenException('Owner profile is not available for this account');
    const owner = await this.repo.getOwnerById(user.ownerId);
    if (!owner) throw new NotFoundException('Owner profile not found');
    return {
      owner_id: owner.ownerId,
      full_name: owner.fullName,
      phone: owner.phone,
      email: owner.email,
      business_name: owner.businessName,
      address: owner.address,
      city: owner.city,
      state: owner.state,
      pincode: owner.pincode,
      support_phone: owner.supportPhone,
      about: owner.about,
      is_verified: owner.isVerified,
      property_count: owner._count.properties,
      settings: owner.settings,
    };
  }

  async updateOwnerProfile(user: AuthUser, dto: UpdateOwnerProfileDto) {
    if (!user.ownerId) throw new ForbiddenException('Owner profile is not available for this account');
    const owner = await this.repo.updateOwner(user.ownerId, dto);
    return {
      owner_id: owner.ownerId,
      full_name: owner.fullName,
      phone: owner.phone,
      email: owner.email,
      business_name: owner.businessName,
      address: owner.address,
      city: owner.city,
      state: owner.state,
      pincode: owner.pincode,
      support_phone: owner.supportPhone,
      about: owner.about,
      is_verified: owner.isVerified,
      property_count: owner._count.properties,
      settings: owner.settings,
    };
  }

  async updateOwnerSettings(user: AuthUser, dto: UpdateOwnerSettingsDto) {
    if (!user.ownerId) throw new ForbiddenException('Owner settings are not available for this account');
    return this.repo.upsertOwnerSettings(user.ownerId, dto);
  }

  async changeOwnerPassword(user: AuthUser, dto: ChangeOwnerPasswordDto) {
    if (!user.ownerId) throw new ForbiddenException('Owner account is not available for this user');
    const auth = await this.repo.findAuthByOwnerId(user.ownerId);
    if (!auth) throw new NotFoundException('Owner auth account not found');
    const valid = await bcrypt.compare(dto.currentPassword, auth.passwordHash);
    if (!valid) throw new ForbiddenException('Current password is invalid');
    const hash = await bcrypt.hash(dto.nextPassword, 12);
    await this.repo.updateAuthPassword(auth.authUserId, hash);
    return { updated: true };
  }

  async listBeds(propertyId: string, roomId: string, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    const room = await this.repo.findRoomById(roomId);
    if (!room || room.propertyId !== propertyId) {
      throw new NotFoundException('Room not found for this property');
    }
    return this.repo.listBeds(roomId);
  }

  async addBed(propertyId: string, roomId: string, bedLabel: string, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    const room = await this.repo.findRoomById(roomId);
    if (!room || room.propertyId !== propertyId) {
      throw new NotFoundException('Room not found for this property');
    }
    return this.repo.createBed(roomId, bedLabel);
  }

  async updateBedStatus(propertyId: string, roomId: string, bedId: string, status: string, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    const bed = await this.repo.findBedById(bedId);
    if (!bed || bed.roomId !== roomId) {
      throw new NotFoundException('Bed not found in this room');
    }
    if (bed.status === 'OCCUPIED' && status !== 'OCCUPIED') {
      throw new BadRequestException('Cannot change status of an occupied bed — checkout the tenant first');
    }
    const valid: BedStatus[] = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'INACTIVE'];
    if (!valid.includes(status as BedStatus)) {
      throw new BadRequestException(`Invalid bed status. Must be one of: ${valid.join(', ')}`);
    }
    return this.repo.updateBedStatus(bedId, status as BedStatus);
  }

  async deleteBed(propertyId: string, roomId: string, bedId: string, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    const bed = await this.repo.findBedById(bedId);
    if (!bed || bed.roomId !== roomId) {
      throw new NotFoundException('Bed not found in this room');
    }
    if (bed.status === 'OCCUPIED') {
      throw new BadRequestException('Cannot delete an occupied bed');
    }
    return this.repo.deleteBed(bedId);
  }

  async deleteProperty(propertyId: string, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    return this.repo.deleteProperty(propertyId);
  }

  async roomsDetailed(propertyId: string, user: AuthUser) {
    await this.assertPropertyAccess(propertyId, user);
    const rooms = await this.repo.roomsWithBedCounts(propertyId);
    return rooms.map((room) => ({
      roomId: room.roomId,
      roomNumber: room.roomNumber,
      floor: room.floor,
      capacity: room.capacity,
      monthlyRent: Number(room.monthlyRent),
      depositAmount: Number(room.depositAmount),
      status: room.status,
      bedCount: room._count.beds,
      beds: room.beds,
      occupants: room.stays.map((s) => ({
        stayId: s.stayId,
        userId: s.user.userId,
        fullName: s.user.fullName,
        phone: s.user.phone,
        checkinAt: s.checkinAt,
        status: s.status,
      })),
      occupiedCount: room.stays.length,
    }));
  }
}
