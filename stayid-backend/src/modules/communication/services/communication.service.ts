import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';

@Injectable()
export class CommunicationService {
  constructor(private readonly prisma: PrismaService) {}

  private ownerId(user: AuthUser) {
    if (isAdmin(user)) throw new BadRequestException('Owner context required');
    if (!user.ownerId) throw new ForbiddenException('Owner account required');
    return user.ownerId;
  }

  listAnnouncements(user: AuthUser) {
    return this.prisma.announcement.findMany({
      where: { ownerId: this.ownerId(user) },
      orderBy: { publishedAt: 'desc' },
      take: 50,
    });
  }

  async createAnnouncement(body: { title: string; body: string; propertyId?: string }, user: AuthUser) {
    const ownerId = this.ownerId(user);
    const announcement = await this.prisma.announcement.create({
      data: {
        ownerId,
        propertyId: body.propertyId,
        title: body.title.trim(),
        body: body.body.trim(),
      },
    });

    const activeTenants = await this.prisma.stay.findMany({
      where: {
        status: { in: ['ACTIVE', 'CHECKOUT_PENDING'] },
        property: {
          ownerId,
          ...(body.propertyId ? { propertyId: body.propertyId } : {}),
        },
      },
      select: { userId: true },
      distinct: ['userId'],
    });

    if (activeTenants.length > 0) {
      await this.prisma.tenantInAppNotification.createMany({
        data: activeTenants.map((t) => ({
          userId: t.userId,
          title: announcement.title,
          body: announcement.body,
          payload: {
            type: 'announcement',
            announcementId: announcement.announcementId,
            propertyId: announcement.propertyId,
          },
        })),
      });
    }

    return announcement;
  }
}
