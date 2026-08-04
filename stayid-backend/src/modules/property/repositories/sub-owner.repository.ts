import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class SubOwnerRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByAuthUserId(authUserId: string) {
    return this.prisma.subOwner.findUnique({
      where: { authUserId },
      include: { auth: { select: { email: true, isActive: true } } },
    });
  }

  listByOwnerId(ownerId: string) {
    return this.prisma.subOwner.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      include: { auth: { select: { email: true, isActive: true } } },
    });
  }

  findByIdForOwner(subOwnerId: string, ownerId: string) {
    return this.prisma.subOwner.findFirst({
      where: { subOwnerId, ownerId },
      include: { auth: { select: { email: true, isActive: true } } },
    });
  }
}
