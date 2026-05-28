import { Injectable } from '@nestjs/common';
import { PropertyRepository } from '../repositories/property.repository';

@Injectable()
export class OccupancyService {
  constructor(private readonly repo: PropertyRepository) {}

  async summary(propertyId: string) {
    const rooms = await this.repo.countRooms(propertyId);
    const occupants = await this.repo.occupancyByProperty(propertyId);
    const totalCapacity = rooms.reduce((s, r) => s + r.capacity, 0);
    return {
      propertyId,
      roomCount: rooms.length,
      totalCapacity,
      activeOccupants: occupants.length,
      availableBeds: totalCapacity - occupants.length,
    };
  }

  async detail(propertyId: string) {
    const rooms = await this.repo.occupancyDetail(propertyId);
    const result = rooms.map((room) => {
      const occupiedCount = room.stays.length;
      return {
        roomId: room.roomId,
        roomNumber: room.roomNumber,
        floor: room.floor,
        capacity: room.capacity,
        occupiedCount,
        availableCount: room.capacity - occupiedCount,
        occupancyPct: room.capacity > 0 ? Math.round((occupiedCount / room.capacity) * 100) : 0,
        beds: room.beds.map((b) => ({
          bedId: b.bedId,
          bedLabel: b.bedLabel,
          status: b.status,
        })),
        tenants: room.stays.map((s) => ({
          userId: s.user.userId,
          fullName: s.user.fullName,
          phone: s.user.phone,
          stayId: s.stayId,
          checkinAt: s.checkinAt,
        })),
      };
    });

    const totalCapacity = result.reduce((s, r) => s + r.capacity, 0);
    const totalOccupied = result.reduce((s, r) => s + r.occupiedCount, 0);

    return {
      propertyId,
      totalRooms: result.length,
      totalCapacity,
      totalOccupied,
      totalAvailable: totalCapacity - totalOccupied,
      overallOccupancyPct: totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0,
      rooms: result,
    };
  }
}
