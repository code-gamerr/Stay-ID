import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class AdminOwnersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOwnerRoleId() {
    return this.prisma.role.findUnique({ where: { roleKey: 'OWNER' } });
  }

  listOwners() {
    return this.prisma.owner.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        properties: { select: { propertyId: true, propertyName: true, isActive: true } },
      },
    });
  }

  findAuthByOwnerId(ownerId: string) {
    return this.prisma.usersAuth.findFirst({
      where: { ownerId },
      include: { userRoles: { include: { role: true } } },
    });
  }

  findAuthByEmail(email: string) {
    return this.prisma.usersAuth.findUnique({ where: { email } });
  }
}
