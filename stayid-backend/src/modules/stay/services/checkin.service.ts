import { BadRequestException, Injectable } from '@nestjs/common';
import { CheckinDto } from '../dto/checkin.dto';
import { StayRepository } from '../repositories/stay.repository';
import { PrismaService } from '../../../database/prisma.service';
import { AuditService } from '../../../shared/audit/audit.service';

@Injectable()
export class CheckinService {
  constructor(
    private readonly repo: StayRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async checkin(dto: CheckinDto, actorAuthUserId?: string) {
    const existing = await this.prisma.activeStayStatus.findUnique({
      where: { userId: dto.userId },
    });
    if (existing?.activeStay) {
      throw new BadRequestException('Tenant already has an active stay');
    }

    const room = await this.prisma.room.findUnique({ where: { roomId: dto.roomId } });
    if (!room || room.propertyId !== dto.propertyId) {
      throw new BadRequestException('Room does not belong to property');
    }

    if (dto.bedId) {
      const bed = await this.prisma.bed.findUnique({ where: { bedId: dto.bedId } });
      if (!bed || bed.roomId !== dto.roomId) {
        throw new BadRequestException('Bed does not belong to room');
      }
      if (bed.status !== 'AVAILABLE') {
        throw new BadRequestException('Bed is not available');
      }
    }

    const activeInRoom = await this.prisma.occupancy.count({
      where: { roomId: dto.roomId, isActive: true },
    });
    if (activeInRoom >= room.capacity) {
      throw new BadRequestException('Room is at capacity');
    }

    const stay = await this.repo.createStay(
      {
        user: { connect: { userId: dto.userId } },
        property: { connect: { propertyId: dto.propertyId } },
        room: { connect: { roomId: dto.roomId } },
        ...(dto.bedId ? { bed: { connect: { bedId: dto.bedId } } } : {}),
        notes: dto.notes,
      },
      dto.depositAmount,
      {
        propertyId: dto.propertyId,
        roomId: dto.roomId,
        userId: dto.userId,
        bedId: dto.bedId,
      },
    );

    if (dto.monthlyRent > 0) {
      await this.prisma.payment.create({
        data: {
          stayId: stay.stayId,
          amount: dto.monthlyRent,
          paymentType: 'RENT',
          status: 'PENDING',
          dueAt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 5),
        },
      });
    }

    await this.audit.log({
      actorAuthUserId,
      action: 'stay.checkin',
      resourceType: 'stay',
      resourceId: stay.stayId,
      afterState: { stayId: stay.stayId, userId: dto.userId, propertyId: dto.propertyId },
    });

    return stay;
  }
}
